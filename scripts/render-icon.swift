import AppKit
import ImageIO

// Renders Selli's app icons from the bag artwork (assets/icon-artwork.png).
// Usage: swiftc -O scripts/render-icon.swift -o /tmp/render-icon && /tmp/render-icon assets
//
// icon.png          iOS / default icon: the artwork at 1024x1024, opaque (iOS rejects alpha).
// adaptive-icon.png Android foreground: the artwork shrunk so the bag sits inside the
//                   central safe zone, on the same red as app.json's adaptiveIcon
//                   backgroundColor, so launcher masks (circle, squircle) never clip it.

let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "assets"
let source = "\(out)/icon-artwork.png"
let red = CGColor(srgbRed: 0x82 / 255.0, green: 0x02 / 255.0, blue: 0x02 / 255.0, alpha: 1)  // #820202

guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: source) as CFURL, nil),
  let artwork = CGImageSourceCreateImageAtIndex(src, 0, nil)
else { fatalError("Cannot read \(source)") }

func render(_ name: String, size: Int, draw: (CGContext, CGRect) -> Void) {
  let ctx = CGContext(
    data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpace(name: CGColorSpace.sRGB)!,
    bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.interpolationQuality = .high
  draw(ctx, CGRect(x: 0, y: 0, width: size, height: size))
  let url = URL(fileURLWithPath: "\(out)/\(name)") as CFURL
  let dest = CGImageDestinationCreateWithURL(url, "public.png" as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, ctx.makeImage()!, nil)
  CGImageDestinationFinalize(dest)
  print("wrote \(name) \(size)x\(size)")
}

render("icon.png", size: 1024) { ctx, rect in
  ctx.setFillColor(red)
  ctx.fill(rect)
  ctx.draw(artwork, in: rect)
}

// Android shows the middle 72 of 108 dp (two thirds). Drawing the artwork at about
// that size frames the bag the same way as on iOS, well inside the 66 dp safe circle.
render("adaptive-icon.png", size: 1024) { ctx, rect in
  ctx.setFillColor(red)
  ctx.fill(rect)
  let side = rect.width * 0.7
  ctx.draw(artwork, in: CGRect(x: rect.midX - side / 2, y: rect.midY - side / 2, width: side, height: side))
}
