Pod::Spec.new do |s|
  s.name           = 'RelateStore'
  s.version        = '1.0.0'
  s.summary        = 'Relate embedded graph store'
  s.description    = 'Opens a Relate store in the app sandbox and runs Cypher sent from JavaScript'
  s.author         = ''
  s.homepage       = 'https://relatedb.ai'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  spm_dependency(s,
    url: 'https://github.com/relatedb/relate',
    requirement: { kind: 'exactVersion', version: '1.4.0' },
    products: ['Relate']
  )

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
