import AppKit
import ImageIO

// Renders Selli's splash wordmark. The app icons come from scripts/render-icon.swift.
// Usage: swiftc -O scripts/render-brand.swift -o /tmp/render-brand && /tmp/render-brand assets
// (the swift interpreter can crash on this; compile it instead).

let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "."
let ink = NSColor(srgbRed: 0x11 / 255.0, green: 0x11 / 255.0, blue: 0x11 / 255.0, alpha: 1)
let paper = NSColor.white

func font(_ size: CGFloat) -> NSFont {
  NSFont(name: "SnellRoundhand-Black", size: size) ?? NSFont(name: "Snell Roundhand", size: size)!
}

/// Draws into a bitmap of the given size and writes a PNG. `opaque` drops the alpha channel (iOS icons must be opaque).
func render(_ name: String, width: Int, height: Int, opaque: Bool, draw: (CGRect) -> Void) {
  let info = opaque ? CGImageAlphaInfo.noneSkipLast.rawValue : CGImageAlphaInfo.premultipliedLast.rawValue
  let ctx = CGContext(
    data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: info)!
  ctx.interpolationQuality = .high
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
  draw(CGRect(x: 0, y: 0, width: width, height: height))
  NSGraphicsContext.restoreGraphicsState()
  let url = URL(fileURLWithPath: "\(out)/\(name)") as CFURL
  let dest = CGImageDestinationCreateWithURL(url, "public.png" as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, ctx.makeImage()!, nil)
  CGImageDestinationFinalize(dest)
  print("wrote \(name) \(width)x\(height)")
}

/// Centers text optically using its glyph bounds rather than the line box.
func drawCentered(_ text: String, size: CGFloat, color: NSColor, in rect: CGRect, nudge: CGPoint = .zero) {
  let attributed = NSAttributedString(string: text, attributes: [.font: font(size), .foregroundColor: color])
  let line = CTLineCreateWithAttributedString(attributed)
  let bounds = CTLineGetImageBounds(line, NSGraphicsContext.current!.cgContext)
  let ctx = NSGraphicsContext.current!.cgContext
  ctx.textPosition = CGPoint(
    x: rect.midX - bounds.midX + nudge.x,
    y: rect.midY - bounds.midY + nudge.y)
  CTLineDraw(line, ctx)
}

// Splash wordmark: ink on white.
// The app is light-only (userInterfaceStyle "light"), so there is one splash.
for (name, color) in [("splash-icon.png", ink)] {
  render(name, width: 1200, height: 520, opaque: false) { rect in
    NSColor.clear.setFill()
    rect.fill()
    drawCentered("Selli", size: 300, color: color, in: rect)
  }
}
