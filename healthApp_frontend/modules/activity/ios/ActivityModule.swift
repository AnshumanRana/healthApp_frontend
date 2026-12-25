import ExpoModulesCore
import HealthKit

public class ActivityModule: Module {
  private let store = HKHealthStore()

  public func definition() -> ModuleDefinition {
    Name("ActivityReader")

    AsyncFunction("read") { (days: Int) async throws -> [String: [String: Double]] in
      guard HKHealthStore.isHealthDataAvailable() else {
        throw NSError(domain: "HealthKit", code: 1)
      }
      let metrics: [(String, HKQuantityType, HKUnit)] = [
        ("steps", HKQuantityType(.stepCount), .count()),
        ("meters", HKQuantityType(.distanceWalkingRunning), .meter()),
        ("kcal", HKQuantityType(.activeEnergyBurned), .kilocalorie())
      ]
      try await self.store.requestAuthorization(toShare: [], read: Set(metrics.map { $0.1 }))
      let calendar = Calendar.current
      let end = Date()
      let start = calendar.date(byAdding: .day, value: 1 - days,
                                to: calendar.startOfDay(for: end))!
      let formatter = DateFormatter()
      formatter.locale = Locale(identifier: "en_US_POSIX")
      formatter.dateFormat = "yyyy-MM-dd"
      var totals = [String: [String: Double]]()
      for (key, type, unit) in metrics {
        let result = try await self.dailySums(type, unit: unit, start: start, end: end)
        for (date, value) in result {
          totals[formatter.string(from: date), default: [:]][key] = value
        }
      }
      return totals
    }
  }

  private func dailySums(_ type: HKQuantityType, unit: HKUnit, start: Date,
                         end: Date) async throws -> [Date: Double] {
    try await withCheckedThrowingContinuation { continuation in
      let query = HKStatisticsCollectionQuery(
        quantityType: type, quantitySamplePredicate: nil, options: .cumulativeSum,
        anchorDate: start, intervalComponents: DateComponents(day: 1))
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
