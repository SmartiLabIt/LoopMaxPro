#!/usr/bin/env python3
# EspWebMedia - things to listen to and to watch, on this PC, to try the player and the television
# without a NAS: a media server (DLNA) that answers the search of the board and gives its folders,
# a folder on the web with its index, a playlist, a podcast, a list of channels, two cameras. The
# sound is a note for each track; the cameras show a bar that moves; the films are public test
# films on the Internet.
#
#   python src/modules/espwebmedia/tools/fake_media.py            on the network of the PC
#   python src/modules/espwebmedia/tools/fake_media.py --no-ssdp  only the web server: the
#                                                                      sound for the simulator
#   python src/modules/espwebmedia/tools/fake_media.py --long     the media server says where
#                                                                      it is with a long address
#
# With a board: the player finds "Musica di prova" among the home servers; the addresses to add
# by hand are printed at the start. With the simulator (.pio/build/native/program.exe) the lists
# are inside the simulator, and this tool gives only the sound, on port 8201.
#
# It only answers who asks: it sends nothing by itself and looks for nothing.
import argparse
import math
import re
import socket
import struct
import threading
import time
import zlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

KIND = "urn:schemas-upnp-org:device:MediaServer:1"
UUID = "uuid:6c6d702d-6661-6b65-2d6d-656469610001"
ALBUMS = ["Dire Straits - Brothers in Arms", "Pink Floyd - The Wall", "Lucio Battisti - Emozioni", "Miles Davis - Kind of Blue"]
NOTES = [("Do", 262), ("Re", 294), ("Mi", 330), ("Fa", 349), ("Sol", 392), ("La", 440), ("Si", 494)]
RATE = 8000


def tone(hz, seconds):
    """A WAV of one note, 8 bit mono: small, and every browser plays it."""
    n = RATE * seconds
    wave = bytes(int(128 + 90 * math.sin(2 * math.pi * hz * i / RATE) * (0.6 + 0.4 * math.sin(2 * math.pi * i / RATE)))
                 for i in range(RATE))
    data = (wave * seconds)[:n]
    return (b"RIFF" + struct.pack("<I", 36 + n) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, RATE, RATE, 1, 8) +
            b"data" + struct.pack("<I", n) + data)


def picture(step):
    """A PNG of 160 x 90: a colour that changes and a white bar that moves, to see a camera live."""
    w, h = 160, 90
    back = bytes((40 + step * 37 % 160, 60 + step * 53 % 120, 90 + step * 29 % 140))
    bar = step * 8 % w
    row = b"\x00" + b"".join(b"\xff\xff\xff" if bar <= x < bar + 12 else back for x in range(w))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) +
            chunk(b"IDAT", zlib.compress(row * h)) + chunk(b"IEND", b""))


FLOWER = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
RABBIT = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
PIECE = "https://test-streams.mux.dev/x36xhzz/url_0/url_462/193039199_mp4_h264_aac_hd_7.ts"


def esc(text):
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def folder(obj, base):
    """The children of a folder of the media server, as DIDL-Lite elements."""
    out = []
    if obj == "0":
        out.append('<container id="1" parentID="0" childCount="4"><dc:title>Musica</dc:title>'
                   '<upnp:class>object.container.storageFolder</upnp:class></container>')
        out.append('<container id="2" parentID="0" childCount="90"><dc:title>Tutti i brani</dc:title>'
                   '<upnp:class>object.container</upnp:class></container>')
        out.append('<container id="3" parentID="0" childCount="2"><dc:title>Video &amp; foto</dc:title>'
                   '<upnp:class>object.container</upnp:class></container>')
    elif obj == "3":
        out.append('<item id="3$0" parentID="3"><dc:title>Un fiore</dc:title><upnp:class>object.item.videoItem</upnp:class>'
                   '<res duration="0:00:05.000" protocolInfo="http-get:*:video/mp4:*">%s</res></item>' % FLOWER)
        out.append('<item id="3$1" parentID="3"><dc:title>Il coniglio</dc:title><upnp:class>object.item.videoItem</upnp:class>'
                   '<res protocolInfo="http-get:*:application/vnd.apple.mpegurl:*">%s</res></item>' % RABBIT)
        out.append('<item id="3$2" parentID="3"><dc:title>Una foto</dc:title><upnp:class>object.item.imageItem.photo</upnp:class>'
                   '<res protocolInfo="http-get:*:image/png:*">%s/cam/snapshot.png</res></item>' % base)
    elif obj == "1":
        for a, name in enumerate(ALBUMS):
            out.append('<container id="1$%d" parentID="1" childCount="8"><dc:title>%s</dc:title>'
                       '<upnp:class>object.container.album.musicAlbum</upnp:class></container>' % (a, esc(name)))
    elif obj == "2" or obj.startswith("1$"):
        album = -1 if obj == "2" else int(obj[2:] or 0)
        for t in range(90 if album < 0 else 8):
            of = t % 4 if album < 0 else album
            # The tracks of the first album let a page read their sound, the others do not.
            url = "%s/tone/%d.wav?album=%d&cors=%d" % (base, 200 + of * 40 + t * 5, of, 1 if of == 0 else 0)
            out.append('<item id="%s$%d" parentID="%s"><dc:title>Traccia %02d</dc:title><upnp:artist>%s</upnp:artist>'
                       '<upnp:class>object.item.audioItem.musicTrack</upnp:class>'
                       '<upnp:albumArtURI>%s/art/%d.svg</upnp:albumArtURI>'
                       '<res duration="0:01:00.000" protocolInfo="http-get:*:audio/wav:*">%s</res></item>'
                       % (obj, t, obj, t + 1, esc(ALBUMS[of].split(" - ")[0]), base, of, esc(url)))
    return out


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "FakeMedia/1.0 UPnP/1.0"

    def handle(self):
        try:
            super().handle()
        except ConnectionError:
            pass   # who listened went to another track

    def log_message(self, fmt, *args):
        print("  %s %s" % (self.client_address[0], fmt % args))

    def base(self):
        return "http://%s" % self.headers.get("Host", "%s:%d" % (self.server.ip, self.server.server_port))

    def give(self, body, kind, status=200, cors=False):
        if isinstance(body, str):
            body = body.encode("utf-8")
        total = len(body)
        start, end = 0, total - 1
        span = re.match(r"bytes=(\d*)-(\d*)$", self.headers.get("Range", ""))
        if span and status == 200 and (span.group(1) or span.group(2)):
            # A piece of a file: how a browser moves along a track.
            if span.group(1):
                start = int(span.group(1))
                end = min(int(span.group(2)), total - 1) if span.group(2) else total - 1
            else:
                start = max(0, total - int(span.group(2)))
            if start > end:
                self.send_response(416)
                self.send_header("Content-Range", "bytes */%d" % total)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            status = 206
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Accept-Ranges", "bytes")
        if status == 206:
            self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, total))
        if cors:
            self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        if self.command != "HEAD":
            try:
                self.wfile.write(body[start:end + 1])
            except (BrokenPipeError, ConnectionError):
                pass   # who listened went to another track

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        url = urlparse(self.path)
        ask = parse_qs(url.query)
        base = self.base()
        m = re.match(r"/tone/(\d+)\.wav$", url.path)
        if m:
            self.give(tone(max(60, min(4000, int(m.group(1)))), 720 if "long" in ask else 60), "audio/wav",
                      cors=ask.get("cors", ["0"])[0] == "1")
        elif re.match(r"/art/\d+\.svg$", url.path):
            n = int(re.findall(r"\d+", url.path)[0])
            self.give('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(%d 70%% 45%%)"/>'
                      '<circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-width="6"/>'
                      '<text x="50" y="60" font-size="30" text-anchor="middle" fill="#fff">%d</text></svg>' % (n * 83 % 360, n),
                      "image/svg+xml", cors=True)
        elif url.path == "/cam/snapshot.png":
            # A camera that gives a picture: another one every second.
            self.give(picture(int(time.time())), "image/png", cors=True)
        elif url.path == "/cam/mjpeg":
            # A camera that gives its pictures one after the other, as an ESP32-CAM does on port 81.
            self.send_response(200)
            self.send_header("Content-Type", "multipart/x-mixed-replace;boundary=frame")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            step = 0
            while self.command != "HEAD":
                png = picture(step)
                self.wfile.write(b"--frame\r\nContent-Type: image/png\r\nContent-Length: %d\r\n\r\n" % len(png) + png + b"\r\n")
                step += 1
                time.sleep(0.25)
        elif url.path in ("/tv/lista.m3u", "/tv/chiusa.m3u"):
            # A list of television; the first lets a page read it, the second only the board.
            self.give('#EXTM3U\n'
                      '#EXTINF:-1 tvg-id="a" tvg-logo="%s/art/1.svg" group-title="Prove",Il coniglio (HLS)\n%s\n'
                      '#EXTINF:-1 tvg-id="b" tvg-logo="%s/art/2.svg" group-title="Prove",Un fiore (MP4)\n%s\n'
                      '#EXTINF:-1 tvg-id="c" tvg-logo="%s/art/3.svg" group-title="Prove",Un pezzo (MPEG-TS)\n%s\n'
                      '#EXTINF:-1 tvg-id="d" group-title="Telecamere, di casa",La telecamera del PC\n%s/cam/mjpeg\n'
                      '#EXTINF:-1 tvg-id="e" group-title="Spenti",Canale che non risponde\n%s/niente.m3u8\n'
                      % (base, RABBIT, base, FLOWER, base, PIECE, base, base) +
                      "".join('#EXTINF:-1 tvg-id="n%d" group-title="Tanti",Canale %03d\n%s?n=%d\n' % (n, n, FLOWER, n) for n in range(1, 241)),
                      "audio/x-mpegurl", cors=url.path == "/tv/lista.m3u")
        elif url.path == "/video/":
            self.give('<html><head><title>Index of /video</title></head><body><a href="../">../</a>\n'
                      '<a href="%s">Un fiore.mp4</a>\n<a href="%s">Il coniglio.m3u8</a>\n<a href="/tone/440.wav">La 440.wav</a></body></html>'
                      % (FLOWER, RABBIT), "text/html")
        elif url.path == "/rootDesc.xml":
            self.give('<?xml version="1.0"?><root xmlns="urn:schemas-upnp-org:device-1-0"><specVersion><major>1</major><minor>0</minor>'
                      '</specVersion><device><deviceType>%s</deviceType><friendlyName>Musica di prova (PC)</friendlyName>'
                      '<manufacturer>LoopMaxPro</manufacturer><modelName>fake_media.py</modelName><UDN>%s</UDN><serviceList>'
                      '<service><serviceType>urn:schemas-upnp-org:service:ConnectionManager:1</serviceType>'
                      '<serviceId>urn:upnp-org:serviceId:ConnectionManager</serviceId><controlURL>/ctl/ConnectionMgr</controlURL>'
                      '<eventSubURL>/evt/ConnectionMgr</eventSubURL><SCPDURL>/ConnectionMgr.xml</SCPDURL></service>'
                      '<service><serviceType>urn:schemas-upnp-org:service:ContentDirectory:1</serviceType>'
                      '<serviceId>urn:upnp-org:serviceId:ContentDirectory</serviceId><controlURL>/ctl/ContentDir</controlURL>'
                      '<eventSubURL>/evt/ContentDir</eventSubURL><SCPDURL>/ContentDir.xml</SCPDURL></service>'
                      '</serviceList></device></root>' % (KIND, UUID), "text/xml; charset=\"utf-8\"")
        elif url.path == "/musica/":
            # As Apache writes the index of a folder.
            self.give('<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2 Final//EN"><html><head><title>Index of /musica</title></head><body>'
                      '<h1>Index of /musica</h1><pre><a href="?C=N;O=D">Name</a> <a href="?C=M;O=A">Last modified</a><hr>'
                      '<a href="/">Parent Directory</a>\n<a href="Sera/">Sera/</a>\n<a href="Scale/">Scale/</a>\n'
                      '<a href="lista.m3u">lista.m3u</a>\n<a href="/tone/440.wav?cors=1">La 440.wav</a>\n'
                      '<a href="/tone/660.wav">Mi 660.wav</a>\n<a href="note.txt">note.txt</a>\n</pre></body></html>', "text/html")
        elif url.path == "/musica/Sera/":
            self.give('<html><head><title>Index of /musica/Sera</title></head><body><a href="../">../</a>\n'
                      '<a href="/tone/330.wav?cors=1">Notturno.wav</a>\n<a href="/tone/247.wav?cors=1">Ninna nanna.wav</a></body></html>',
                      "text/html")
        elif url.path == "/musica/Scale/":
            # Many files: more than a page of the player holds.
            self.give('<html><body><a href="../">../</a>\n' + "\n".join(
                '<a href="/tone/%d.wav?cors=1&amp;n=%d">Scala %02d - %s.wav</a>' % (hz + i, i, i + 1, name)
                for i, (name, hz) in enumerate(NOTES * 12)) + '</body></html>', "text/html")
        elif url.path == "/musica/lista.m3u":
            self.give("#EXTM3U\n" + "".join("#EXTINF:60,Prova - %s\n/tone/%d.wav?cors=1\n" % n for n in NOTES), "audio/x-mpegurl")
        elif url.path == "/podcast.xml":
            self.give('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">'
                      '<channel><title>Il podcast di prova</title><description>Una storia a settimana, &lt;b&gt;finta&lt;/b&gt;</description>'
                      '<itunes:image href="%s/art/9.svg"/>' % base + "".join(
                          '<item><title>Episodio %d</title><description><![CDATA[<p>Di che cosa parliamo nell\'episodio %d, con un '
                          '<a href="%s/tone/1000.wav">link</a> che non è l\'episodio.</p>]]></description>'
                          '<pubDate>Mon, %02d Oct 2026 05:00:00 +0200</pubDate><itunes:duration>00:12:00</itunes:duration>'
                          '<enclosure url="%s/tone/%d.wav?long=1&amp;cors=1" type="audio/wav"/></item>'
                          % (e, e, base, 1 + e % 28, base, 200 + e) for e in range(120, 0, -1)) + '</channel></rss>',
                      "application/rss+xml")
        else:
            self.give("not here\n", "text/plain", status=404)

    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("Content-Length", "0"))).decode("utf-8", "replace")
        if urlparse(self.path).path != "/ctl/ContentDir" or "Browse" not in self.headers.get("SOAPAction", ""):
            self.give("not here\n", "text/plain", status=404)
            return

        def value(tag, default=""):
            m = re.search(r"<%s>([^<]*)</%s>" % (tag, tag), body)
            return m.group(1) if m else default

        children = folder(value("ObjectID", "0"), self.base())
        start = int(value("StartingIndex", "0") or 0)
        count = int(value("RequestedCount", "0") or 0) or len(children)
        page = children[start:start + count]
        didl = ('<DIDL-Lite xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/" xmlns:dc="http://purl.org/dc/elements/1.1/" '
                'xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/">' + "".join(page) + '</DIDL-Lite>')
        print("  browse %s from %d: %d of %d" % (value("ObjectID", "0"), start, len(page), len(children)))
        self.give('<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" '
                  's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body>'
                  '<u:BrowseResponse xmlns:u="urn:schemas-upnp-org:service:ContentDirectory:1"><Result>%s</Result>'
                  '<NumberReturned>%d</NumberReturned><TotalMatches>%d</TotalMatches><UpdateID>1</UpdateID>'
                  '</u:BrowseResponse></s:Body></s:Envelope>' % (esc(didl), len(page), len(children)), 'text/xml; charset="utf-8"')


def my_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.168.1.1", 9))   # nothing is sent: it only tells which address goes out
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def ssdp(ip, port, long_location):
    """Answers who looks for the media servers of the network, as a NAS does."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP)
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(("", 1900))
    s.setsockopt(socket.IPPROTO_IP, socket.IP_ADD_MEMBERSHIP, socket.inet_aton("239.255.255.250") + socket.inet_aton(ip))
    where = "http://%s:%d/rootDesc.xml%s" % (ip, port, "?content=%s-a-long-address-as-some-servers-have" % UUID if long_location else "")
    while True:
        data, who = s.recvfrom(2048)
        text = data.decode("utf-8", "replace")
        if not text.startswith("M-SEARCH"):
            continue
        m = re.search(r"^ST:\s*(.+?)\s*$", text, re.M | re.I)
        asked = m.group(1) if m else ""
        if asked not in ("ssdp:all", "upnp:rootdevice", KIND):
            continue
        print("  search from %s for %s" % (who[0], asked))
        answer = ("HTTP/1.1 200 OK\r\nCACHE-CONTROL: max-age=1800\r\nEXT:\r\nLOCATION: %s\r\n"
                  "SERVER: Python UPnP/1.0 FakeMedia/1.0\r\nST: %s\r\nUSN: %s::%s\r\n\r\n" % (where, KIND, UUID, KIND))
        s.sendto(answer.encode("ascii"), who)


def main():
    p = argparse.ArgumentParser(description="Things to listen to on this PC, to try the player of EspWebMedia")
    p.add_argument("--port", type=int, default=8201)
    p.add_argument("--ip", default="", help="the address of this PC in the network of the board; found by itself when left out")
    p.add_argument("--no-ssdp", action="store_true", help="no answer to the search of the media servers")
    p.add_argument("--long", action="store_true", help="the media server says where it is with a long address")
    a = p.parse_args()
    ip = a.ip or my_ip()
    server = ThreadingHTTPServer(("0.0.0.0", a.port), Handler)
    server.ip = ip
    base = "http://%s:%d" % (ip, a.port)
    print("Things to listen to, at %s" % base)
    if not a.no_ssdp:
        threading.Thread(target=ssdp, args=(ip, a.port, a.long), daemon=True).start()
        print("  media server    Musica di prova (PC): the player finds it among the home servers")
    print("  folder          %s/musica/" % base)
    print("  playlist        %s/musica/lista.m3u" % base)
    print("  podcast         %s/podcast.xml" % base)
    print("  channels        %s/tv/lista.m3u   (and /tv/chiusa.m3u, which only the board can read)" % base)
    print("  cameras         %s/cam/mjpeg   %s/cam/snapshot.png" % (base, base))
    print("  video folder    %s/video/" % base)
    print("  one track       %s/tone/440.wav" % base)
    print("Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
