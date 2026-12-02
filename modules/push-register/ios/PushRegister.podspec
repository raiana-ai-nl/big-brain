Pod::Spec.new do |s|
  s.name           = 'PushRegister'
  s.version        = '1.0.0'
  s.summary        = 'Registers the app with Apple push'
  s.description    = 'Calls UIApplication.registerForRemoteNotifications, which the Firebase messaging library skips on Apple Silicon simulators'
  s.author         = ''
  s.homepage       = 'https://developer.apple.com/documentation/uikit/uiapplication/registerforremotenotifications()'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
