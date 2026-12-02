# Adds a capture-only UI test target to a disposable CI checkout. The release
# project and production app contain no testing switches or simulated purchases.
require 'json'
require 'fileutils'
require 'securerandom'
require 'xcodeproj'

root = File.expand_path('..', __dir__)
input_dir = File.join(root, 'build/ios-review-inputs')
FileUtils.mkdir_p(input_dir)
catalog = JSON.parse(File.read(File.join(root, 'store/tip-products.json')))
products = catalog.fetch('products').map do |product|
  localizations = %w[en-US es-MX].map do |locale|
    localized = product.fetch(locale)
    raise "Description exceeds Apple's 45-character limit" if localized.fetch('description').length > 45
    {
      'description' => localized.fetch('description'),
      'displayName' => localized.fetch('name'),
      'locale' => locale.tr('-', '_')
    }
  end
  {
    'displayPrice' => product.fetch('suggestedUSD'),
    'familyShareable' => false,
    'internalID' => SecureRandom.uuid,
    'localizations' => localizations,
    'productID' => product.fetch('id'),
    'referenceName' => product.fetch('en-US').fetch('name'),
    'type' => 'Consumable'
  }
end
config_path = File.join(input_dir, 'Tips.storekit')
File.write(config_path, JSON.pretty_generate({
  'identifier' => 'LOCAL-REVIEW-ONLY',
  'nonRenewingSubscriptions' => [],
  'products' => products,
  'settings' => {
    '_askToBuyEnabled' => false, '_disableDialogs' => false,
    '_failTransactionsEnabled' => false, '_locale' => 'en_US',
    '_storefront' => 'USA', '_storeKitErrors' => []
  },
  'subscriptionGroups' => [], 'version' => { 'major' => 3, 'minor' => 0 }
}))

project = Xcodeproj::Project.open(File.join(root, 'ios/App/App.xcodeproj'))
raise 'Use a clean checkout for review captures' if project.targets.any? { |t| t.name == 'ReviewCapture' }
app = project.targets.find { |t| t.name == 'App' }
raise 'App target missing' unless app
test = project.new_target(:ui_test_bundle, 'ReviewCapture', :ios, '15.0')
test.add_dependency(app)
test.build_configurations.each do |config|
  config.build_settings.merge!({
    'PRODUCT_BUNDLE_IDENTIFIER' => "#{catalog.fetch('bundleId')}.reviewtests",
    'PRODUCT_NAME' => 'ReviewCapture',
    'GENERATE_INFOPLIST_FILE' => 'YES', 'SWIFT_VERSION' => '5.0',
    'TEST_TARGET_NAME' => 'App', 'TARGETED_DEVICE_FAMILY' => '1,2',
    'CODE_SIGNING_ALLOWED' => 'NO',
    'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks', '@loader_path/Frameworks']
  })
end
group = project.main_group.new_group('ReviewCapture')
source = group.new_file(File.join(root, ENV.fetch('CAPTURE_SOURCE', 'ios/ReviewCapture/ReviewCaptureTests.swift')))
test.source_build_phase.add_file_reference(source)
config_ref = group.new_file(config_path)
test.resources_build_phase.add_file_reference(config_ref)
project.root_object.attributes['TargetAttributes'] ||= {}
project.root_object.attributes['TargetAttributes'][test.uuid] = { 'TestTargetID' => app.uuid }
project.save
scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(app, test, launch_target: true)
scheme.test_action.build_configuration = 'Debug'
scheme.launch_action.build_configuration = 'Debug'
scheme.launch_action.xml_element.add_element('StoreKitConfigurationFileReference', {
  'identifier' => '../../../build/ios-review-inputs/Tips.storekit'
})
scheme.save_as(project.path, 'ReviewCapture', true)
puts 'Prepared isolated UI capture target with three LOCAL test products.'
