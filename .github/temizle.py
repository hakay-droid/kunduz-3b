"""Kunduz müşteri 3B sayfaları: süresi dolanları siler (Haki, 2026-12-20: her bağlantı 1 hafta).

Aynı kural iki yerde çalışır:
  - GitHub'daki açık depoda (hakay-droid/kunduz-3b) her saat, .github/workflows/temizle.yml ile (bilgisayar kapalıyken de);
  - Kunduz yardımcısında (render_sunucu.py), bilgisayardaki kopyada.
Süre her "İnternete koy"da baştan başlar: <kod>/yayin.json → {"tarih": "...UTC..."}.
Kullanım: python temizle.py <klasör> [--metasiz-sil]   (depoda: yayin.json'u olmayan sayfa da silinir)
"""
import json
import os
import re
import shutil
import stat
import sys
from datetime import datetime, timedelta, timezone

SURE = timedelta(days=7)
KOD = re.compile(r"^[a-z0-9]{6,16}$")


def bitis(klasor):
    """Sayfanın kapanacağı an (UTC); yayın kaydı yoksa None."""
    try:
        t = json.load(open(os.path.join(klasor, "yayin.json"), encoding="utf-8"))["tarih"]
        return datetime.fromisoformat(t.replace("Z", "+00:00")) + SURE
    except (OSError, ValueError, KeyError):
        return None


def sayfalar(kok):
    return [k for k in sorted(os.listdir(kok)) if KOD.match(k) and os.path.isfile(os.path.join(kok, k, "index.html"))]


def suresi_dolanlar(kok, metasiz_sil=False, simdi=None):
    simdi = simdi or datetime.now(timezone.utc)
    L = []
    for k in sayfalar(kok):
        b = bitis(os.path.join(kok, k))
        if (b is None and metasiz_sil) or (b is not None and b <= simdi):
            L.append(k)
    return L


def sil(yol):
    def yaz_ac(f, p, _):   # Windows: Git'in salt okunur dosyaları
        os.chmod(p, stat.S_IWRITE)
        f(p)
    shutil.rmtree(yol, onerror=yaz_ac)


def temizle(kok, metasiz_sil=False, simdi=None):
    L = suresi_dolanlar(kok, metasiz_sil, simdi)
    for k in L:
        sil(os.path.join(kok, k))
    return L


if __name__ == "__main__":
    kok = sys.argv[1] if len(sys.argv) > 1 else "."
    silinen = temizle(kok, "--metasiz-sil" in sys.argv)
    print("silinen:", ", ".join(silinen) or "yok")
    cikti = os.environ.get("GITHUB_OUTPUT")
    if cikti:
        open(cikti, "a").write(f"silindi={'1' if silinen else '0'}\n")
