Pod::Spec.new do |s|
  s.name = 'ActivityReader'
  s.version = '0.1.0'
  s.summary = 'Read daily activity totals'
  s.author = 'HealthApp'
  s.homepage = 'https://developer.apple.com/documentation/healthkit'
  s.license = 'Private'
  s.platform = :ios, '15.1'
  s.source = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'HealthKit'
  s.source_files = '*.swift'
  s.swift_version = '5.9'
end
