import AppKit
import Foundation

let expected = URL(fileURLWithPath: CommandLine.arguments[1]).appendingPathComponent(".background.tiff")
let data = FileHandle.standardInput.readDataToEndOfFile()
var stale = false
let url = try URL(resolvingBookmarkData: data, options: [.withoutUI, .withoutMounting], relativeTo: nil, bookmarkDataIsStale: &stale)
print("Background", url.path, "stale:", stale)
guard url.path == expected.path, !stale, let image = NSImage(contentsOf: url),
      Set(image.representations.map { $0.pixelsWide }) == [640, 1280] else { exit(1) }
