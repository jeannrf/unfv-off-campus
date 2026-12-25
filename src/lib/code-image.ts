type Receipt = { reference: string; trackingCode: string };

const SIZE = { width: 1080, height: 1350 }; // 4:5, whole on a phone screen

/** Draws the private code as a picture, on the device: nothing is sent anywhere. */
async function drawCode({ reference, trackingCode }: Receipt): Promise<File> {
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
  const display = `${css.getPropertyValue("--font-bricolage").trim() || "sans-serif"}, sans-serif`;
  const sans = `${css.getPropertyValue("--font-figtree").trim() || "sans-serif"}, sans-serif`;
  await Promise.all([document.fonts.load(`800 80px ${display}`), document.fonts.load(`600 40px ${sans}`)]).catch(() => {});

  const canvas = document.createElement("canvas");
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const text = (value: string, y: number, font: string, fill: string) => {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.fillText(value, SIZE.width / 2, y, SIZE.width - 200);
  };

  ctx.fillStyle = color("ember");
  ctx.fillRect(0, 0, SIZE.width, SIZE.height);
  ctx.textAlign = "center";
  text("OFF CAMPUS", 135, `800 72px ${display}`, "#ffffff");

  ctx.fillStyle = color("paper");
  ctx.beginPath();
  ctx.roundRect(60, 200, SIZE.width - 120, 1070, 28);
  ctx.fill();

  text("Tu código privado", 325, `800 68px ${display}`, color("ink"));
  text("Sirve para consultar el estado de tu reporte", 390, `500 38px ${sans}`, color("ink-soft"));

  ctx.strokeStyle = color("ink");
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(110, 450, SIZE.width - 220, 400, 28);
  ctx.stroke();
  // Two groups per line, with the hyphens, so it can also be typed by hand.
  const groups = trackingCode.split("-");
  const lines = [groups.slice(0, 2), groups.slice(2, 4), groups.slice(4)].filter((l) => l.length);
  lines.forEach((line, i) => {
    const last = i === lines.length - 1;
    text(line.join("-") + (last ? "" : "-"), 570 + i * 110, "700 88px ui-monospace, Menlo, Consolas, 'Droid Sans Mono', monospace", color("ink"));
  });

  text(`Reporte ${reference}`, 945, `700 46px ${sans}`, color("ink"));
  text("Consúltalo en", 1030, `500 36px ${sans}`, color("ink-soft"));
  text(`${window.location.host}/seguimiento`, 1082, `700 40px ${sans}`, color("ember"));
  text("No compartas esta imagen: quien tenga el código", 1175, `500 34px ${sans}`, color("ink-soft"));
  text("puede ver el estado. Si lo pierdes, no se recupera.", 1220, `500 34px ${sans}`, color("ink-soft"));

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no image");
  return new File([blob], `off-campus-${reference}.png`, { type: "image/png" });
}

/** iPads introduce themselves as Macs, but Macs have no touch screen. */
const isAppleTouch = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/**
 * Saves the code as a picture. On iPhone a download would land in Files, so the
 * system sheet is opened instead: it offers "Save Image", which goes to Photos.
 * Returns false when the person closes that sheet.
 */
export async function saveCodeImage(receipt: Receipt): Promise<boolean> {
  const file = await drawCode(receipt);
  if (isAppleTouch() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return false;
      // Any other failure: fall through to a normal download.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000); // some phones read it late
  return true;
}
