import ExpoModulesCore
import HealthKit

public class ActivityModule: Module {
  private let store = HKHealthStore()

  private let metrics: [(String, HKQuantityType, HKUnit)] = [
    ("steps", HKQuantityType(.stepCount), .count()),
    ("meters", HKQuantityType(.distanceWalkingRunning), .meter()),
    ("kcal", HKQuantityType(.activeEnergyBurned), .kilocalorie())
  ]

  public func definition() -> ModuleDefinition {
    Name("ActivityReader")

    Function("getStepGoal") { () -> Int in
      UserDefaults.standard.integer(forKey: "dailyStepGoal")
    }

    Function("setStepGoal") { (steps: Int) in
      UserDefaults.standard.set(steps, forKey: "dailyStepGoal")
    }

    // HealthKit reports whether a prompt is needed, keeping read decisions private.
    AsyncFunction("needsAuthorization") { () async throws -> Bool in
      let status = try await self.store.statusForAuthorizationRequest(
        toShare: [], read: Set(self.metrics.map { $0.1 }))
      return status != .unnecessary
    }

    AsyncFunction("requestAccess") { () async throws -> Void in
      try await self.store.requestAuthorization(toShare: [], read: Set(self.metrics.map { $0.1 }))
    }

    AsyncFunction("read") { (days: Int) async throws -> [String: [String: Double]] in
      guard HKHealthStore.isHealthDataAvailable() else {
        throw NSError(domain: "HealthKit", code: 1)
      }
      let calendar = Calendar.current
      let end = Date()
      let start = calendar.date(byAdding: .day, value: 1 - days,
                                to: calendar.startOfDay(for: end))!
      let formatter = DateFormatter()
      formatter.locale = Locale(identifier: "en_US_POSIX")
      formatter.dateFormat = "yyyy-MM-dd"
      var totals = [String: [String: Double]]()
      for (key, type, unit) in self.metrics {
        let result = try await self.sums(type, unit: unit, start: start, end: end, interval: DateComponents(day: 1))
        for (date, value) in result {
          totals[formatter.string(from: date), default: [:]][key] = value
        }
      }
      return totals
    }

    AsyncFunction("readHours") { (date: String) async throws -> [String: [String: Double]] in
      let formatter = DateFormatter()
      formatter.locale = Locale(identifier: "en_US_POSIX")
      formatter.dateFormat = "yyyy-MM-dd"
      let calendar = Calendar.current
      guard let start = formatter.date(from: date),
            let end = calendar.date(byAdding: .day, value: 1, to: start) else {
        throw NSError(domain: "InvalidActivityDate", code: 1)
      }
      var hours = [String: [String: Double]]()
      for (key, type, unit) in self.metrics where key != "kcal" {
        let values = try await self.sums(type, unit: unit, start: start, end: end,
                                         interval: DateComponents(hour: 1))
        for (date, value) in values where date >= start && date < end {
          let hour = String(calendar.component(.hour, from: date))
          hours[hour, default: [:]][key, default: 0] += value
        }
      }
      return hours
    }
  }

  private func sums(_ type: HKQuantityType, unit: HKUnit, start: Date,
                    end: Date, interval: DateComponents) async throws -> [Date: Double] {
    try await withCheckedThrowingContinuation { continuation in
      let query = HKStatisticsCollectionQuery(
        quantityType: type, quantitySamplePredicate: nil, options: .cumulativeSum,
        anchorDate: start, intervalComponents: interval)
      query.initialResultsHandler = { _, collection, error in
        if let error = error {
          continuation.resume(throwing: error)
          return
        }
        var values = [Date: Double]()
        collection?.enumerateStatistics(from: start, to: end) { stats, _ in
          values[stats.startDate] = stats.sumQuantity()?.doubleValue(for: unit)
        }
        continuation.resume(returning: values)
      }
      store.execute(query)
    }
  }
}
