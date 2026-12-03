/** Browser receipt compositor. Vendored pdf-lib; no network or Google service calls. */
var ReceiptPackRenderer = (function () {
  'use strict';
  var PT = 72 / 25.4, A4 = [210 * PT, 297 * PT], MARGIN = 10 * PT, GAP = 4 * PT;
  var LIMITS = Object.freeze({ files: 20, sourcePages: 40, fileBytes: 10 * 1024 * 1024, totalBytes: 20 * 1024 * 1024, imagePixels: 16000000, outputPages: 80, outputBytes: 25 * 1024 * 1024 });
  function fail(reference, message) { throw new Error((reference ? reference + ': ' : '') + message); }
  function finite(value, label, min, max) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail('', label + ' must be between ' + min + ' and ' + max + '.');
    return value;
  }
  function rotation(value) { value = value == null ? 0 : value; if (![0, 90, 180, 270].includes(value)) fail('', 'Rotation must be 0, 90, 180 or 270.'); return value; }
  function bytesFromBase64(value, reference) {
    if (typeof value !== 'string' || !value.length || value.length > Math.ceil(LIMITS.fileBytes / 3) * 4) fail(reference, 'Receipt is empty or exceeds 10 MiB.');
    var raw; try { raw = atob(value); } catch (_) { fail(reference, 'Receipt transfer is invalid. Reload the source and retry.'); }
    if (raw.length > LIMITS.fileBytes) fail(reference, 'Receipt exceeds 10 MiB.');
    return Uint8Array.from(raw, function (c) { return c.charCodeAt(0); });
  }
  function base64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(s); }
  function imageDimensions(bytes, mime) {
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), width, height;
    if (mime === 'image/png') {
      if (bytes.length < 24 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a || view.getUint32(12) !== 0x49484452) fail('', 'Invalid PNG header.');
      width = view.getUint32(16); height = view.getUint32(20);
    } else if (mime === 'image/jpeg') {
      if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216) fail('', 'Invalid JPEG header.');
      var offset = 2;
      while (offset < bytes.length) {
        if (bytes[offset++] !== 255) fail('', 'Invalid JPEG marker.');
        while (offset < bytes.length && bytes[offset] === 255) offset++;
        var marker = bytes[offset++];
        if (marker === 217 || marker === 218) break;
        if (marker === 1 || (marker >= 208 && marker <= 215)) continue;
        if (offset + 2 > bytes.length) fail('', 'Truncated JPEG header.');
        var length = view.getUint16(offset); if (length < 2 || offset + length > bytes.length) fail('', 'Invalid JPEG segment.');
        if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker)) {
          if (length < 8) fail('', 'Invalid JPEG size.'); height = view.getUint16(offset + 3); width = view.getUint16(offset + 5); break;
        }
        offset += length;
      }
    } else fail('', 'Use PNG, JPEG or PDF.');
    if (!width || !height || width * height > LIMITS.imagePixels) fail('', 'Image dimensions are invalid or exceed 16 million pixels.');
    return { width: width, height: height };
  }
  function labelRegion(label, pageWidth, pageHeight) {
    if (!label || label.reviewed !== true) fail('', 'A full-size receipt needs an explicitly reviewed blank label area on every source page.');
    var x = finite(label.xMm, 'Label left position', 0, 297) * PT, y = finite(label.yMm, 'Label top position', 0, 297) * PT;
    var width = finite(label.widthMm, 'Label width', 10, 297) * PT, height = finite(label.heightMm, 'Label height', 5, 297) * PT;
    if (x + width > pageWidth + 0.001 || y + height > pageHeight + 0.001) fail('', 'The reviewed label area extends outside this source page.');
    return { x: x, y: pageHeight - y - height, width: width, height: height };
  }
  // SHA-256 fallback also works in a local browser fixture without a secure origin.
  function sha256(bytes) {
    var k = [], h = [], prime = 2, found = 0;
    while (found < 64) { var isPrime = true; for (var divisor = 2; divisor * divisor <= prime; divisor++) if (prime % divisor === 0) { isPrime = false; break; }
      if (isPrime) { if (found < 8) h.push((Math.sqrt(prime) % 1 * 4294967296) >>> 0); k.push((Math.cbrt(prime) % 1 * 4294967296) >>> 0); found++; } prime++; }
    var length = Math.ceil((bytes.length + 9) / 64) * 64, data = new Uint8Array(length); data.set(bytes); data[bytes.length] = 128;
    var view = new DataView(data.buffer); view.setUint32(length - 8, Math.floor(bytes.length / 536870912)); view.setUint32(length - 4, (bytes.length * 8) >>> 0);
    function rr(n, bits) { return (n >>> bits) | (n << (32 - bits)); }
    var w = new Uint32Array(64);
    for (var offset = 0; offset < length; offset += 64) {
      for (var i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
      for (i = 16; i < 64; i++) { var x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ (x >>> 3)) + w[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ (y >>> 10))) >>> 0; }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], z = h[7];
      for (i = 0; i < 64; i++) { var t1 = (z + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + k[i] + w[i]) >>> 0;
        var t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0; z = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0; }
      [a, b, c, d, e, f, g, z].forEach(function (v, index) { h[index] = (h[index] + v) >>> 0; });
    }
    return h.map(function (v) { return v.toString(16).padStart(8, '0'); }).join('');
  }
  async function digest(bytes) {
    if (globalThis.crypto && crypto.subtle) return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    return sha256(bytes);
  }
  function canvas(width, height) { var c = document.createElement('canvas'); c.width = width; c.height = height; return c; }
  function wrap(text, width, size) {
    var c = canvas(1, 1), context = c.getContext('2d'); context.font = size + 'px sans-serif';
    var lines = [], line = ''; Array.from(String(text)).forEach(function (ch) { if (context.measureText(line + ch).width > width && line) { lines.push(line); line = ch; } else line += ch; }); if (line) lines.push(line);
    return lines;
  }
  async function labelImage(doc, text, width, fixedHeight, size) {
    var lines = wrap(text, width - 4, size), needed = lines.length * size * 1.25 + 4, height = fixedHeight || needed;
    if (needed > height + 0.001) fail('', 'The reviewed blank area is too small for the full label. Increase its height to at least ' + Math.ceil(needed / PT) + ' mm, or choose another safe blank area.');
    var c = canvas(Math.ceil(width * 3), Math.ceil(height * 3)), context = c.getContext('2d'); context.scale(3, 3); context.fillStyle = 'white'; context.fillRect(0, 0, width, height); context.fillStyle = 'black'; context.font = size + 'px sans-serif'; context.textBaseline = 'middle';
    lines.forEach(function (line, i) { context.fillText(line, 2, 2 + (i + 0.5) * size * 1.25); });
    return { image: await doc.embedPng(c.toDataURL('image/png')), height: height };
  }
  function drawAsset(page, g, x, y) {
    if (g.kind === 'physical') { page.drawRectangle({ x: x, y: y, width: g.width, height: g.height, borderWidth: 0.5, borderColor: PDFLib.rgb(0.4, 0.4, 0.4), borderDashArray: [3, 3] }); return; }
    var angle = g.intrinsicRotation || 0, opt = { x: x, y: y, width: angle % 180 ? g.height : g.width, height: angle % 180 ? g.width : g.height, rotate: PDFLib.degrees(-angle) };
    if (angle === 90) opt.y += g.height; else if (angle === 180) { opt.x += g.width; opt.y += g.height; } else if (angle === 270) opt.x += g.width;
    if (g.kind === 'pdf') page.drawPage(g.asset, opt); else page.drawImage(g.asset, opt);
  }
  async function render(input) {
    var started = Date.now(), files = input && input.files, totalBytes = 0, sourcePages = 0, fragments = [], warnings = [], sources = [], mappings = [], pages = [];
    if (!Array.isArray(files) || files.length < 1 || files.length > LIMITS.files) fail('', 'Select 1–20 receipt or physical-original positions.');
    if (typeof PDFLib === 'undefined' || !PDFLib.PDFDocument) fail('', 'The bundled PDF renderer is missing. Reinstall the complete reviewed bundle.');
    var doc = await PDFLib.PDFDocument.create(), ids = new Set(), creation = new Date(input.createdAt); if (!Number.isFinite(creation.getTime())) fail('', 'The print job creation time is invalid.'); doc.setCreationDate(creation); doc.setModificationDate(creation); doc.setTitle('Receipt pack ' + input.eventCode + ' ' + input.week); doc.setCreator('KY Speedy Claims');
    var ordered = files.slice().sort(function (a, b) { return a.receiptNumber - b.receiptNumber; });
    for (var fi = 0; fi < ordered.length; fi++) {
      var file = ordered[fi], ref = file.reference, id = file.id;
      if (typeof id !== 'string' || !id || ids.has(id)) fail(ref, 'Receipt selection contains an invalid or duplicate claim.'); ids.add(id);
      if (!Number.isSafeInteger(file.receiptNumber) || file.receiptNumber < 1 || typeof ref !== 'string' || !ref || typeof (file.fullName || file.claimant) !== 'string' || !(file.fullName || file.claimant)) fail(ref, 'Receipt reference and full claimant name are required.');
      if (file.receiptLabel !== undefined && (typeof file.receiptLabel !== 'string' || !/^[A-Z][1-9][0-9]*$/.test(file.receiptLabel) || !Number.isSafeInteger(Number(file.receiptLabel.slice(1))))) fail(ref, 'Invalid category receipt number.');
      var userRotation; try { userRotation = rotation(file.rotation); } catch (e) { fail(ref, e.message); }
      if (file.mode === 'physical' || file.kind === 'physical') {
        fragments.push({ file: file, kind: 'physical', width: (userRotation % 180 ? 120 : 80) * PT, height: (userRotation % 180 ? 80 : 120) * PT, sourcePage: 0, sourcePageCount: 0, fragment: 1, fragmentCount: 1 }); continue;
      }
      var bytes = bytesFromBase64(file.base64, ref); totalBytes += bytes.length; if (totalBytes > LIMITS.totalBytes) fail('', 'Selected receipt data exceeds 20 MiB. Split the pack.');
      if (file.sha256 && await digest(bytes) !== file.sha256) fail(ref, 'Source bytes changed during transfer. Refresh the selection.');
      if (file.mime === 'application/pdf') {
        var pdf, count;
        try { pdf = await PDFLib.PDFDocument.load(bytes, { throwOnInvalidObject: true }); count = pdf.getPageCount(); if (pdf.isEncrypted || !count) throw new Error('Invalid PDF'); }
        catch (_) { fail(ref, 'PDF is corrupt, encrypted or unsupported. Supply an unencrypted, valid PDF.'); }
        if (sourcePages + count > LIMITS.sourcePages) fail(ref, 'Selection exceeds 40 source pages.'); sourcePages += count; sources.push({ id: id, pageCount: count, fileId: file.receiptFileId || file.fileId });
        for (var pi = 0; pi < count; pi++) {
          try {
            var p = pdf.getPage(pi), annots = p.node.Annots(); if (annots && annots.size()) fail('', 'PDF annotations/forms need a flattened source so visible appearances are preserved.');
            var crop = p.getCropBox(), media = p.getMediaBox(), rawUnit = p.node.get(PDFLib.PDFName.of('UserUnit')), unit = rawUnit ? rawUnit.asNumber() : 1;
            finite(unit, 'PDF user unit', 0.01, 75000); finite(crop.width, 'PDF page width', 0.01, 200000); finite(crop.height, 'PDF page height', 0.01, 200000);
            var angle = ((p.getRotation().angle + userRotation) % 360 + 360) % 360; rotation(angle);
            var w = (angle % 180 ? crop.height : crop.width) * unit, h = (angle % 180 ? crop.width : crop.height) * unit;
            if (!((w <= A4[0] + 0.75 && h <= A4[1] + 0.75) || (w <= A4[1] + 0.75 && h <= A4[0] + 0.75))) fail('', 'This PDF page is larger than A4 at 100%. It will not be shrunk. Supply an A4/receipt-size source.');
            var asset = await doc.embedPage(p, { left: crop.x, bottom: crop.y, right: crop.x + crop.width, top: crop.y + crop.height });
            fragments.push({ file: file, kind: 'pdf', asset: asset, width: w, height: h, intrinsicRotation: angle, sourcePage: pi + 1, sourcePageCount: count, fragment: 1, fragmentCount: 1, cropBox: crop, mediaBox: media, userUnit: unit });
          } catch (e) { fail(ref + ' page ' + (pi + 1), e.message); }
        }
      } else if (file.mime === 'image/png' || file.mime === 'image/jpeg') {
        var bitmap;
        try { imageDimensions(bytes, file.mime); bitmap = await createImageBitmap(new Blob([bytes], { type: file.mime }), { imageOrientation: 'from-image' }); }
        catch (e) { fail(ref, 'Image cannot be decoded: ' + e.message); }
        if (bitmap.width * bitmap.height > LIMITS.imagePixels) { bitmap.close(); fail(ref, 'Image exceeds 16 million pixels.'); }
        if (++sourcePages > LIMITS.sourcePages) { bitmap.close(); fail(ref, 'Selection exceeds 40 source pages.'); }
        var widthMm; try { widthMm = finite(file.widthMm == null ? 80 : file.widthMm, 'Image print width (mm)', 20, 297); } catch (e) { bitmap.close(); fail(ref, e.message); }
        var source = canvas(userRotation % 180 ? bitmap.height : bitmap.width, userRotation % 180 ? bitmap.width : bitmap.height), ctx = source.getContext('2d'); ctx.fillStyle = 'white'; ctx.fillRect(0, 0, source.width, source.height); ctx.translate(source.width / 2, source.height / 2); ctx.rotate(userRotation * Math.PI / 180); ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2); bitmap.close();
        var physicalWidth = widthMm * PT, ratio = physicalWidth / source.width, imagePaperHeight = physicalWidth > A4[0] + 0.75 ? A4[0] : A4[1], maxHeight = imagePaperHeight - 2 * MARGIN - 36 - 100, wholeHeight = source.height * ratio, fitsPaper = (physicalWidth <= A4[0] + 0.75 && wholeHeight <= A4[1] + 0.75) || (physicalWidth <= A4[1] + 0.75 && wholeHeight <= A4[0] + 0.75), fullImage = fitsPaper && (physicalWidth > A4[0] - 2 * MARGIN || wholeHeight > maxHeight), pixelHeight = fullImage ? source.height : Math.max(1, Math.floor(maxHeight / ratio)), parts = Math.ceil(source.height / pixelHeight);
        if (parts + fragments.length > LIMITS.outputPages * 4) fail(ref, 'This image needs too many continued fragments. Choose a smaller print width or split the source.');
        if (source.width / (widthMm / 25.4) < 120) warnings.push(ref + ': low image resolution at the chosen physical width. Review legibility at 100%.');
        if (parts > 1) warnings.push(ref + ': long image preserved in ' + parts + ' labelled continued fragments at ' + widthMm + ' mm width.');
        sources.push({ id: id, pageCount: 1, fileId: file.receiptFileId || file.fileId });
        for (var fragment = 0; fragment < parts; fragment++) {
          var partHeight = Math.min(pixelHeight, source.height - fragment * pixelHeight), segment = canvas(source.width, partHeight); segment.getContext('2d').drawImage(source, 0, fragment * pixelHeight, source.width, partHeight, 0, 0, source.width, partHeight);
          fragments.push({ file: file, kind: 'image', asset: await doc.embedPng(segment.toDataURL('image/png')), width: physicalWidth, height: partHeight * ratio, sourcePage: 1, sourcePageCount: 1, fragment: fragment + 1, fragmentCount: parts, pixelStart: fragment * pixelHeight, pixelEnd: fragment * pixelHeight + partHeight, sourcePixelHeight: source.height });
        }
      } else fail(ref, 'Unsupported receipt type. Use PNG, JPEG or PDF.');
    }
    var current = null, cursorX, cursorTop, rowHeight;
    function newPage(width, height, dedicated) {
      if (pages.length >= LIMITS.outputPages) fail('', 'Pack exceeds 80 output pages. Split the selection.');
      var record = { page: doc.addPage([width, height]), width: width, height: height, dedicated: !!dedicated, labels: [] }; pages.push(record);
      if (!dedicated) { current = record; cursorX = MARGIN; cursorTop = height - MARGIN - 6; rowHeight = 0; } return record;
    }
    for (var gi = 0; gi < fragments.length; gi++) {
      var g = fragments[gi], f = g.file, name = f.fullName || f.claimant, label = (f.receiptLabel ? f.receiptLabel + ' | ' : '') + f.reference + ' | ' + name + (g.kind === 'physical' ? ' | PHYSICAL ORIGINAL — attach below' : ' | source ' + g.sourcePage + '/' + g.sourcePageCount) + (g.fragmentCount > 1 ? ' | continued ' + g.fragment + '/' + g.fragmentCount : '') + (f.backup ? ' | BACKUP COPY — original not held' : '');
      var labelWidth = Math.max(g.width, 80 * PT), labelHeight = wrap(label, labelWidth - 4, 9).length * 9 * 1.25 + 4, target, x, y, region;
      if (g.width > A4[0] - 2 * MARGIN + 0.001 || g.height + labelHeight > A4[1] - 2 * MARGIN - 30) {
        // Full-size PDFs get their own A4 page, including landscape when required.
        var landscape = g.width > A4[0] + 0.75, paperW = landscape ? A4[1] : A4[0], paperH = landscape ? A4[0] : A4[1];
        if (g.width > paperW + 0.75 || g.height > paperH + 0.75) fail(f.reference, 'Receipt cannot fit A4 at its requested physical size. No automatic shrinking is permitted.');
        // Preserve common rounded A4 dimensions exactly, rather than clipping 0.1 point.
        paperW = Math.max(paperW, g.width); paperH = Math.max(paperH, g.height); target = newPage(paperW, paperH, true); current = null;
        x = (paperW - g.width) / 2; y = (paperH - g.height) / 2;
        var outsideTop = paperH - y - g.height, outsideWidth = Math.min(labelWidth, paperW - 2 * MARGIN), fullFooter = input.eventCode + ' | week ' + input.week + ' | ' + input.jobId + ' | ' + input.createdAt + ' | Page 80 of 80', outsideHeight = wrap(label + ' | ' + fullFooter, outsideWidth - 4, 8).length * 10 + 4;
        if (outsideTop >= outsideHeight + 4) region = { x: Math.max(MARGIN, (paperW - outsideWidth) / 2), y: y + g.height + 2, width: outsideWidth, height: outsideHeight };
        else {
          try { region = labelRegion((f.labels && f.labels[g.sourcePage - 1]) || f.label, paperW, paperH); } catch (e) { fail(f.reference + ' page ' + g.sourcePage, e.message); }
          warnings.push(f.reference + ' page ' + g.sourcePage + ': original printed at 100%; label uses the finance-reviewed blank area.');
        }
      } else {
        if (!current) newPage(A4[0], A4[1], false);
        if (cursorX + labelWidth > A4[0] - MARGIN + 0.001) { cursorX = MARGIN; cursorTop -= rowHeight + GAP; rowHeight = 0; }
        if (cursorTop - labelHeight - g.height < MARGIN + 24) newPage(A4[0], A4[1], false);
        target = current; x = cursorX; y = cursorTop - labelHeight - g.height; region = { x: x, y: cursorTop - labelHeight, width: labelWidth, height: labelHeight };
        cursorX += labelWidth + GAP; rowHeight = Math.max(rowHeight, g.height + labelHeight);
      }
      drawAsset(target.page, g, x, y); target.labels.push({ text: label, region: region, reference: f.reference, fullPage: target.dedicated });
      var mapping = { id: f.id, sourcePage: g.sourcePage, sourcePageCount: g.sourcePageCount, fragment: g.fragment, fragmentCount: g.fragmentCount, outputPage: pages.indexOf(target) + 1, xMm: x / PT, yMm: y / PT, widthMm: g.width / PT, heightMm: g.height / PT, rotation: rotation(f.rotation), scale: 1 };
      mapping.bounds = { xMm: mapping.xMm, yMm: mapping.yMm, widthMm: mapping.widthMm, heightMm: mapping.heightMm };
      if (g.kind !== 'physical') mapping.sourceFileId = f.receiptFileId || f.fileId;
      if (g.kind === 'pdf') { mapping.intrinsicRotation = g.intrinsicRotation; mapping.cropBox = g.cropBox; mapping.mediaBox = g.mediaBox; mapping.userUnit = g.userUnit; }
      if (g.kind === 'image') { mapping.pixelStart = g.pixelStart; mapping.pixelEnd = g.pixelEnd; mapping.sourcePixelHeight = g.sourcePixelHeight; }
      if (target.dedicated) mapping.label = { xMm: region.x / PT, yMm: (target.height - region.y - region.height) / PT, widthMm: region.width / PT, heightMm: region.height / PT, reviewed: true };
      mappings.push(mapping);
    }
    for (var pageIndex = 0; pageIndex < pages.length; pageIndex++) {
      var pageRecord = pages[pageIndex], footer = input.eventCode + ' | week ' + input.week + ' | ' + input.jobId + ' | ' + input.createdAt + ' | Page ' + (pageIndex + 1) + ' of ' + pages.length;
      for (var li = 0; li < pageRecord.labels.length; li++) {
        var lab = pageRecord.labels[li], content = lab.text + (lab.fullPage ? ' | ' + footer : ''), labelAsset;
        try { labelAsset = await labelImage(doc, content, lab.region.width, lab.region.height, lab.fullPage ? 8 : 9); } catch (e) { fail(lab.reference, e.message); }
        pageRecord.page.drawImage(labelAsset.image, { x: lab.region.x, y: lab.region.y, width: lab.region.width, height: lab.region.height });
      }
      if (!pageRecord.dedicated) { var footerAsset = await labelImage(doc, footer, pageRecord.width - 2 * MARGIN, 22, 8); pageRecord.page.drawImage(footerAsset.image, { x: MARGIN, y: MARGIN - 4, width: pageRecord.width - 2 * MARGIN, height: 22 }); }
    }
    var output = await doc.save(); if (output.length > LIMITS.outputBytes) fail('', 'Output exceeds 25 MiB. Split the pack.');
    return { pdfBase64: base64(output), pageCount: pages.length, pages: pages.map(function (p) { return { widthMm: p.width / PT, heightMm: p.height / PT }; }), mappings: mappings, sources: sources, warnings: warnings, sourcePages: sourcePages, bytes: output.length, pdfSha256: await digest(output), elapsedMs: Date.now() - started };
  }
  return { render: render, limits: LIMITS, imageDimensions: imageDimensions, labelRegion: labelRegion, rotation: rotation, sha256: sha256 };
}());
if (typeof module !== 'undefined' && module.exports) module.exports = ReceiptPackRenderer;
