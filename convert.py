"""Gör webbversioner av bilder och filmer i work/ och lägger dem i docs/assets/media/.
Kör via convert-media.bat. Rör aldrig HTML-sidorna eller originalen."""
import io, re, subprocess, sys, tempfile, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "docs"
OUT = SITE / "assets" / "media"
IMAGES = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
VIDEOS = {".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"}
Image.MAX_IMAGE_PIXELS = None


def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def fresh(src, *outs):
    return all(o.exists() and o.stat().st_mtime >= src.stat().st_mtime for o in outs)


def image(src, dest, large=True):
    """dest.webp (1600 px) till sidan och dest-large.webp (2800 px) till lightboxen."""
    im = ImageOps.exif_transpose(Image.open(src))
    icc = im.info.pop("icc_profile", None)
    if im.mode not in ("RGB", "RGBA", "CMYK"):
        im = im.convert("RGBA" if "A" in im.getbands() or "transparency" in im.info else "RGB")
    if icc:  # räkna om till webbfärger (sRGB) med bildens egen färgprofil, även för CMYK
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"),
                                           outputMode="RGBA" if im.mode == "RGBA" else "RGB")
        except ImageCms.PyCMSError:
            pass
        im.info.pop("icc_profile", None)
    if im.mode == "CMYK":
        im = im.convert("RGB")
    size = None
    for suffix, width in ((".webp", 1600), ("-large.webp", 2800))[:2 if large else 1]:
        w = min(width, im.width)
        small = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        small.save(dest.with_name(dest.name + suffix), quality=82, method=4)
        size = size or small.size
    return size, im.mode == "RGBA" and im.getchannel("A").getextrema()[0] < 255


def ffmpeg(*args):
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-y", *map(str, args)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r


def video(src, dest):
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", ffmpeg("-i", src).stderr)
    dur = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) if m else 0
    h264 = ("-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        jobs = {
            "full.mp4": ("-i", src, "-vf", "scale='min(1920,iw)':-2", *h264, "-crf", 21, "-c:a", "aac", "-b:a", "160k"),
            "preview.mp4": ("-ss", dur * .3 if dur > 12 else 0, "-t", 8, "-i", src, "-an", "-vf", "scale=960:-2", *h264, "-crf", 27),
            "poster.png": ("-ss", dur * .6, "-i", src, "-frames:v", 1),
        }
        for name, args in jobs.items():
            r = ffmpeg(*args, tmp / name)
            if r.returncode or not (tmp / name).exists():
                raise RuntimeError(f"{src.name}: {r.stderr[-600:]}")
        size, _ = image(tmp / "poster.png", dest, large=False)
        dest.with_name(dest.name + "-preview.mp4").write_bytes((tmp / "preview.mp4").read_bytes())
        dest.with_name(dest.name + ".mp4").write_bytes((tmp / "full.mp4").read_bytes())
    return size


def convert(src, folder):
    """Returnerar HTML att klistra in, eller None om filen redan är klar."""
    stem = slugify(src.stem)
    dest = folder / stem
    path = f"../{folder.relative_to(SITE).as_posix()}/{stem}"
    film = src.suffix.lower() in VIDEOS
    large = not film and folder != OUT  # porträttet och filmernas stillbilder visas aldrig i stort format
    outs = [".webp"] + (["-large.webp"] if large else []) + ([".mp4", "-preview.mp4"] if film else [])
    if fresh(src, *(folder / (stem + s) for s in outs)):
        return None
    folder.mkdir(parents=True, exist_ok=True)
    if film:
        (w, h), cut, href, extra = video(src, dest), False, f"{path}.mp4", f' data-preview="{path}-preview.mp4"'
    else:
        ((w, h), cut), href, extra = image(src, dest, large), f"{path}-large.webp", ""
    return (f'    <a href="{href}"{" class=\"cutout\"" if cut else ""}>\n'
            f'      <img src="{path}.webp" width="{w}" height="{h}" alt="" loading="lazy"{extra}>\n    </a>')


def main():
    jobs, failed = [], False
    with ThreadPoolExecutor(4) as pool:
        portrait = ROOT / "images" / "johan.jpg"
        if portrait.exists():
            jobs.append(("johan.jpg", None, pool.submit(convert, portrait, OUT)))
        for d in sorted(p for p in (ROOT / "work").glob("*") if p.is_dir()):
            for f in sorted(d.iterdir()):
                if f.suffix.lower() in IMAGES | VIDEOS:
                    jobs.append((f.name, slugify(d.name), pool.submit(convert, f, OUT / slugify(d.name))))
    new = 0
    for name, page, job in jobs:
        try:
            html = job.result()
        except Exception as e:
            failed = True
            print(f"FEL: {name}: {e}")
            continue
        if html:
            new += 1
            if page:
                # sidor som redan visar bilder från mappen, annars en sida med mappens namn
                hits = [f"docs/case/{f.name}" for f in sorted((SITE / "case").glob("*.html"))
                        if f"media/{page}/" in f.read_text("utf-8")]
                pages = " eller ".join(hits) or f"docs/case/{page}.html"
                print(f"\n{name} - klistra in i {pages}, inuti <div class=\"gallery\">:\n{html}")
    print(f"\nKlart. {new} nya eller ändrade filer, {len(jobs) - new} oförändrade." if not failed else "\nNågra filer misslyckades, se ovan.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
