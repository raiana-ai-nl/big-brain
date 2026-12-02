Pod::Spec.new do |s|
  s.name           = 'NearbyExchange'
  s.version        = '1.0.0'
  s.summary        = 'Sends data straight between two nearby phones'
  s.description    = 'Pairs two phones that hold the same code over MultipeerConnectivity (Bluetooth and peer-to-peer Wi-Fi) and exchanges encrypted messages, with no server in between'
  s.author         = ''
  s.homepage       = 'https://developer.apple.com/documentation/multipeerconnectivity'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'MultipeerConnectivity', 'CryptoKit'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
