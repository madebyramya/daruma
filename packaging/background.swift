import AppKit
let lake = NSImage(contentsOfFile: "lake.png")!
for scale in [1,2] {
    let bitmap = NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:640*scale,pixelsHigh:400*scale,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
    bitmap.size = NSSize(width:640,height:400)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    let rect = NSRect(x:0,y:0,width:640,height:400)
    let paper = NSColor(red:1,green:0.97,blue:0.91,alpha:1)
    paper.setFill(); rect.fill()
    lake.draw(in:NSRect(x:-36,y:0,width:712,height:400),from:.zero,operation:.sourceOver,fraction:1)
    NSGradient(colors:[paper.withAlphaComponent(0),paper.withAlphaComponent(0.94),paper])!.draw(in:rect,angle:90)
    func label(_ text:String,_ size:CGFloat,_ y:CGFloat,_ weight:NSFont.Weight){
        let attrs:[NSAttributedString.Key:Any] = [.font:NSFont.systemFont(ofSize:size,weight:weight),.foregroundColor:NSColor(red:0.19,green:0.14,blue:0.11,alpha:1)]
        let str = NSAttributedString(string:text,attributes:attrs)
        str.draw(at:NSPoint(x:(640-str.size().width)/2,y:y))
    }
    label("Install Daruma",29,326,.semibold)
    label("Drag Daruma to the Applications folder",15,297,.regular)
    let arrow = NSBezierPath()
    arrow.move(to:NSPoint(x:288,y:208)); arrow.line(to:NSPoint(x:352,y:208))
    arrow.move(to:NSPoint(x:341,y:219)); arrow.line(to:NSPoint(x:352,y:208));arrow.line(to:NSPoint(x:341,y:197))
    NSColor(red:0.78,green:0.20,blue:0.12,alpha:1).setStroke()
    arrow.lineCapStyle = .round; arrow.lineJoinStyle = .round; arrow.lineWidth=3; arrow.stroke()
    NSGraphicsContext.restoreGraphicsState()
    let suffix = scale == 1 ? "" : "@2x"
    try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"dist/mac-release/install"+suffix+".png"))
}
