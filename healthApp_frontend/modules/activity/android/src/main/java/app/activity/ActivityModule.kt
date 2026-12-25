package app.activity

import android.annotation.TargetApi
import android.app.Activity
import android.content.pm.PackageManager
import android.health.connect.*
import android.health.connect.datatypes.*
import android.os.Build
import android.os.Bundle
import android.os.OutcomeReceiver
import android.widget.TextView
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.time.LocalDate
import java.time.Period

class PrivacyActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setContentView(TextView(this).apply {
      setPadding(48, 120, 48, 48)
      textSize = 18f
      text = "Stride reads steps, distance and active calories to display daily totals on this device. You can change access in Health Connect at any time."
    })
  }
}

class ActivityModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ActivityReader")

    AsyncFunction("read") { days: Int, promise: Promise ->
      val context = appContext.reactContext
      if (Build.VERSION.SDK_INT < 34 || context == null) {
        promise.reject("UNAVAILABLE", "Health Connect requires Android 14 or newer.", null)
      } else {
        val manager = context.getSystemService(HealthConnectManager::class.java)
        if (manager == null) {
          promise.reject("UNAVAILABLE", "Health Connect unavailable.", null)
        } else {
          val metrics = listOf("READ_STEPS", "READ_DISTANCE", "READ_ACTIVE_CALORIES_BURNED")
          val allowed = metrics.filter {
            context.checkSelfPermission("android.permission.health.$it") == PackageManager.PERMISSION_GRANTED
          }
          DailyReader(manager, promise).read(days, allowed)
        }
      }
    }
  }
}

@TargetApi(34)
private class DailyReader(val manager: HealthConnectManager, val promise: Promise) {
  private val totals = mutableMapOf<String, MutableMap<String, Double>>()

  fun read(days: Int, permissions: List<String>) {
    val today = LocalDate.now()
    val filter = LocalTimeRangeFilter.Builder()
      .setStartTime(today.minusDays(days - 1L).atStartOfDay())
      .setEndTime(today.plusDays(1).atStartOfDay())
      .build()
    val queries = mutableListOf<() -> Unit>()
    fun next() {
      if (queries.isEmpty()) promise.resolve(totals) else queries.removeAt(0).invoke()
    }
    if ("READ_STEPS" in permissions) queries.add {
      aggregate(filter, StepsRecord.STEPS_COUNT_TOTAL, "steps", ::next) { it.toDouble() }
    }
    if ("READ_DISTANCE" in permissions) queries.add {
      aggregate(filter, DistanceRecord.DISTANCE_TOTAL, "meters", ::next) { it.inMeters }
    }
    if ("READ_ACTIVE_CALORIES_BURNED" in permissions) queries.add {
      aggregate(filter, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL, "kcal", ::next) {
        it.inCalories / 1000.0
      }
    }
    next()
  }

  private fun <T : Any> aggregate(
    filter: TimeRangeFilter, metric: AggregationType<T>, key: String,
    next: () -> Unit, convert: (T) -> Double
  ) {
    val request = AggregateRecordsRequest.Builder<T>(filter).addAggregationType(metric).build()
    manager.aggregateGroupByPeriod(request, Period.ofDays(1), { it.run() },
      object : OutcomeReceiver<List<AggregateRecordsGroupedByPeriodResponse<T>>, HealthConnectException> {
        override fun onResult(rows: List<AggregateRecordsGroupedByPeriodResponse<T>>) {
          for (row in rows) {
            val value = row.get(metric) ?: continue
            val date = row.startTime.toLocalDate().toString()
            totals.getOrPut(date) { mutableMapOf() }[key] = convert(value)
          }
          next()
        }

        override fun onError(error: HealthConnectException) {
          promise.reject("READ_FAILED", "Unable to read activity.", error)
        }
      })
  }
}
