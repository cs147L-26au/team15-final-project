import AppKit
import ImageIO

// Renders Selli's app icon, Android adaptive icon, and splash wordmarks.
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

/// The price-tag mark: a rounded tag with a punched hole, angled like a hang tag.
func drawTag(center: CGPoint, width: CGFloat, color: NSColor, holeColor: NSColor) {
  let ctx = NSGraphicsContext.current!.cgContext
  ctx.saveGState()
  ctx.translateBy(x: center.x, y: center.y)
  ctx.rotate(by: -.pi / 4)
  let h = width * 0.62
  let body = NSBezierPath()
  let notch = h * 0.5
  // Pointed end on the left, square end on the right, softly rounded.
  body.move(to: CGPoint(x: -width / 2, y: 0))
  body.line(to: CGPoint(x: -width / 2 + notch, y: h / 2))
  body.line(to: CGPoint(x: width / 2, y: h / 2))
  body.line(to: CGPoint(x: width / 2, y: -h / 2))
  body.line(to: CGPoint(x: -width / 2 + notch, y: -h / 2))
  body.close()
  body.lineJoinStyle = .round
  body.lineWidth = width * 0.08
  color.setFill()
  color.setStroke()
  body.fill()
  body.stroke()
  holeColor.setFill()
  let r = h * 0.13
  NSBezierPath(ovalIn: CGRect(x: -width / 2 + notch * 0.62 - r, y: -r, width: r * 2, height: r * 2)).fill()
  ctx.restoreGState()
}

// iOS / default icon: white script S on ink, with a small tag in the corner.
render("icon.png", width: 1024, height: 1024, opaque: true) { rect in
  ink.setFill()
  rect.fill()
  drawCentered("S", size: 760, color: paper, in: rect, nudge: CGPoint(x: -40, y: 20))
  drawTag(center: CGPoint(x: 790, y: 250), width: 180, color: paper, holeColor: ink)
}

// Android adaptive foreground: same mark, kept inside the central safe zone (66%).
render("adaptive-icon.png", width: 1024, height: 1024, opaque: false) { rect in
  NSColor.clear.setFill()
  rect.fill()
  drawCentered("S", size: 460, color: paper, in: rect, nudge: CGPoint(x: -24, y: 12))
  drawTag(center: CGPoint(x: 652, y: 370), width: 104, color: paper, holeColor: ink)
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
