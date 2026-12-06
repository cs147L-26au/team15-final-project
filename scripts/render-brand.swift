import AppKit
import CoreText
import ImageIO

// Renders Selli's splash wordmark, light and dark. The app icons come from scripts/render-icon.swift.
// Usage: swiftc -O scripts/render-brand.swift -o /tmp/render-brand && /tmp/render-brand assets
// (the swift interpreter can crash on this; compile it instead). Run it from the project root
// so it can find assets/fonts.
//
// The wordmark matches src/components/Wordmark.tsx: lowercase "selli" in Plus Jakarta Sans
// ExtraBold (800), letter spacing -0.045 of the size, and a dot in the accent color tucked
// 0.05 of the size closer to the "i". Colors come from src/theme.ts (text, accent, background).

let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "."

func color(_ hex: UInt32) -> NSColor {
  NSColor(
    srgbRed: CGFloat((hex >> 16) & 0xff) / 255, green: CGFloat((hex >> 8) & 0xff) / 255,
    blue: CGFloat(hex & 0xff) / 255, alpha: 1)
}

let fontURL = URL(fileURLWithPath: "assets/fonts/PlusJakartaSans_800ExtraBold.ttf")
var registerError: Unmanaged<CFError>?
if !CTFontManagerRegisterFontsForURL(fontURL as CFURL, .process, &registerError) {
  print("note: font registration said \(String(describing: registerError?.takeRetainedValue()))")
}
let descriptors = CTFontManagerCreateFontDescriptorsFromURL(fontURL as CFURL) as! [CTFontDescriptor]

func font(_ size: CGFloat) -> NSFont {
  CTFontCreateWithFontDescriptor(descriptors[0], size, nil) as NSFont
}

/// Draws into a transparent bitmap and writes a PNG.
func render(_ name: String, width: Int, height: Int, draw: (CGRect) -> Void) {
  let ctx = CGContext(
    data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpace(name: CGColorSpace.sRGB)!,
    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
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

/// "selli." with the app's tracking, centered optically on its glyph bounds.
func drawWordmark(size: CGFloat, letters: NSColor, dot: NSColor, in rect: CGRect) {
  let tracking = -0.045 * size
  let text = NSMutableAttributedString(
    string: "selli.", attributes: [.font: font(size), .foregroundColor: letters, .kern: tracking])
  // The dot is its own glyph in the app, pulled 0.05 of the size toward the "i".
  text.addAttribute(.kern, value: tracking - 0.05 * size, range: NSRange(location: 4, length: 1))
  text.addAttribute(.foregroundColor, value: dot, range: NSRange(location: 5, length: 1))
  let line = CTLineCreateWithAttributedString(text)
  let ctx = NSGraphicsContext.current!.cgContext
  let bounds = CTLineGetImageBounds(line, ctx)
  ctx.textPosition = CGPoint(x: rect.midX - bounds.midX, y: rect.midY - bounds.midY)
  CTLineDraw(line, ctx)
}

// Light: theme text #171717 with the Cardinal dot (accent #8C1515), on white.
// Dark: theme text #F5F1EC with the dark accent dot #F29A94, on #141210 (set in app.json).
for (name, letters, dot) in [
  ("splash-icon.png", color(0x171717), color(0x8C1515)),
  ("splash-icon-dark.png", color(0xF5F1EC), color(0xF29A94)),
] {
  render(name, width: 1200, height: 520) { rect in
    NSColor.clear.setFill()
    rect.fill()
    drawWordmark(size: 330, letters: letters, dot: dot, in: rect)
  }
}
