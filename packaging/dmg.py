import os
root = os.path.abspath('dist/mac-release')
files = [os.path.join(root, 'Daruma-darwin-' + defines['arch'], 'Daruma.app')]
symlinks = {'Applications': '/Applications'}
icon_locations = {'Daruma.app': (180,192), 'Applications': (460,192)}
window_rect = ((180,150),(640,400))
icon_size = 100
text_size = 13
background = os.path.join(root, 'install.png')
icon = os.path.abspath('dist/App.icns')
format = 'UDZO'
