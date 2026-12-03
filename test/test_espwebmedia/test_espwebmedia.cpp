// Tests on the PC of EspWebMedia: what the device keeps for the radio of the page (favourites,
// the addresses of the player), what it reads on the network for the player and for the
// television (the media servers, their folders, a folder on the web, a podcast, a playlist, a
// list of channels), and the login to Spotify it keeps.
// The network is the one the test decides.
#include "../support/online_system.h"

#if __has_include("../../src/modules/espwebmedia/module.json")

#include <cstdio>
#include <cstring>
#include <string>
#include <vector>

#include "../../src/modules/espwebmedia/src/net.h"
#include "services/storage/storage_service.h"

using namespace lmp;
using namespace lmp::test;
namespace net = espwebmedia::net;

lmp::sdk::Module& lmp_module_espwebmedia();

void setUp() {}
void tearDown() { Logger::setInstance(nullptr); }

namespace {

constexpr const char* kTarget = "mod.espwebmedia";
const hal::Ip4 kNas = hal::Ip4::of(192, 168, 1, 20);
constexpr const char* kDesc = "http://192.168.1.20:8200/rootDesc.xml";
constexpr const char* kControl = "http://192.168.1.20:8200/ctl/ContentDir";

struct Box {
  OnlineSystem sys{true, nullptr, 1500, {&lmp_module_espwebmedia()}};
  hal::native::Probe& net() { return sys.pc().probe; }
  hal::native::HttpClient& web() { return sys.pc().httpClient; }
  Status command(const char* name, const char* args, const char** field = nullptr) {
    return sys.command(kTarget, name, args, field);
  }
  // A command that answers with a result: the result, as JSON.
  std::string result(const char* name, const char* args) {
    Json<16384> out;
    out.w.beginObject();
    CmdContext ctx;
    ctx.source = CmdSource::Local;
    ctx.result = &out.w;
    const Status s = sys.kernel().commands().execute(kTarget, name, JsonValue::parse(args), ctx);
    out.w.endObject();
    TEST_ASSERT_TRUE_MESSAGE(s == Status::Ok, name);
    TEST_ASSERT_TRUE_MESSAGE(out.w.complete(), name);
    return out.text();
  }
  // A search or a reading, to its end: how it ended, and what it found.
  Status read(const char* name, const char* args, std::string& found) {
    uint32_t ref = 0;
    const Status s = sys.command(kTarget, name, args, nullptr, &ref);
    if (s != Status::Pending) return s;
    TEST_ASSERT_TRUE(ref != 0);
    Status outcome = Status::Pending;
    for (int i = 0; i < 40 && !sys.done(ref, outcome); ++i) sys.advance(250);
    TEST_ASSERT_TRUE_MESSAGE(outcome != Status::Pending, name);
    found = result("net.result", "{}");
    return outcome;
  }
  IStorage& files() { return *static_cast<IStorage*>(sys.kernel().services().find(ServiceId::Storage)->api()); }
};

bool has(const std::string& text, const char* piece) { return text.find(piece) != std::string::npos; }

// An answer read alone, in pieces of a few bytes as a network gives them.
struct Read {
  char window[4096];
  char out[8192];
  net::Page page;
  net::Reader reader;
  std::string text;
  bool whole = true;

  Read(net::Kind kind, const char* base, const std::string& body, size_t piece = 7, uint16_t from = 0,
       size_t room = sizeof(out), const char* type = nullptr) {
    page.begin(out, room, from);
    reader.begin(kind, base, &page, window, sizeof(window));
    if (type) reader.header("Content-Type", type);
    for (size_t at = 0; at < body.size() && whole; at += piece) {
      const size_t n = body.size() - at < piece ? body.size() - at : piece;
      whole = reader.feed(reinterpret_cast<const uint8_t*>(body.data()) + at, n);
    }
    reader.end();
    text = std::string("[") + out + "]";
  }
  size_t count() const { return page.count; }
};

// The answer of a media server to Browse: the list is XML written inside XML.
std::string escaped(const std::string& xml) {
  std::string out;
  for (char c : xml) {
    if (c == '<') out += "&lt;";
    else if (c == '>') out += "&gt;";
    else if (c == '&') out += "&amp;";
    else if (c == '"') out += "&quot;";
    else out += c;
  }
  return out;
}

std::string browseAnswer(const std::string& didl, int total) {
  return "<?xml version=\"1.0\"?><s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\"><s:Body>"
         "<u:BrowseResponse xmlns:u=\"urn:schemas-upnp-org:service:ContentDirectory:1\"><Result>" +
         escaped("<DIDL-Lite xmlns=\"urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/\">" + didl + "</DIDL-Lite>") +
         "</Result><NumberReturned>3</NumberReturned><TotalMatches>" + std::to_string(total) +
         "</TotalMatches><UpdateID>1</UpdateID></u:BrowseResponse></s:Body></s:Envelope>";
}

const char* const kFolderDidl =
    "<container id=\"64$1\" parentID=\"64\" childCount=\"12\"><dc:title>Rock &amp; Blues</dc:title>"
    "<upnp:class>object.container.storageFolder</upnp:class></container>"
    "<item id=\"64$2\" parentID=\"64\"><dc:title>Gita al mare</dc:title><upnp:class>object.item.videoItem</upnp:class>"
    "<res protocolInfo=\"http-get:*:video/mp4:*\">http://192.168.1.20:8200/MediaItems/9.mp4</res></item>"
    "<item id=\"64$3\" parentID=\"64\"><dc:title>Sultans of Swing</dc:title><upnp:artist>Dire Straits</upnp:artist>"
    "<upnp:class>object.item.audioItem.musicTrack</upnp:class>"
    "<upnp:albumArtURI>http://192.168.1.20:8200/AlbumArt/7-21.jpg</upnp:albumArtURI>"
    "<res protocolInfo=\"http-get:*:image/jpeg:*\">http://192.168.1.20:8200/Thumbnails/21.jpg</res>"
    "<res size=\"8123456\" duration=\"0:05:47.000\" protocolInfo=\"http-get:*:audio/mpeg:DLNA.ORG_PN=MP3\">"
    "http://192.168.1.20:8200/MediaItems/21.mp3?a=1&amp;b=2</res></item>";

const char* const kServerDesc =
    "<?xml version=\"1.0\"?><root xmlns=\"urn:schemas-upnp-org:device-1-0\"><device>"
    "<deviceType>urn:schemas-upnp-org:device:MediaServer:1</deviceType><friendlyName>NAS di casa</friendlyName>"
    "<serviceList><service><serviceType>urn:schemas-upnp-org:service:ConnectionManager:1</serviceType>"
    "<controlURL>/ctl/ConnectionMgr</controlURL></service><service>"
    "<serviceType>urn:schemas-upnp-org:service:ContentDirectory:1</serviceType>"
    "<serviceId>urn:upnp-org:serviceId:ContentDirectory</serviceId><controlURL>/ctl/ContentDir</controlURL>"
    "<eventSubURL>/evt/ContentDir</eventSubURL></service></serviceList></device></root>";

const char* const kFeed =
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<rss version=\"2.0\" xmlns:itunes=\"http://www.itunes.com/dtds/podcast-1.0.dtd\">"
    "<channel><title>Il podcast della scienza</title><description>Ogni settimana &lt;b&gt;una storia&lt;/b&gt;</description>"
    "<itunes:image href=\"https://cdn.example.org/scienza.jpg\"/>"
    "<item><title><![CDATA[Episodio 2: i buchi neri]]></title><description><![CDATA[<p>Un testo lungo con un "
    "<a href=\"https://example.org/altro.mp3\">link</a> che non \xC3\xA8 l'episodio.</p>]]></description>"
    "<pubDate>Tue, 06 Oct 2026 08:00:00 GMT</pubDate><itunes:duration>1:02:03</itunes:duration>"
    "<enclosure url=\"https://cdn.example.org/ep2.mp3?x=1&amp;y=2\" length=\"123\" type=\"audio/mpeg\"/></item>"
    "<item><title>Episodio 1</title><itunes:summary>Il primo.</itunes:summary><itunes:duration>754</itunes:duration>"
    "<enclosure url=\"https://cdn.example.org/ep1.mp3\" type=\"audio/mpeg\"/></item>"
    "<item><title>Solo testo</title><description>Senza audio</description></item></channel></rss>";

}  // namespace

// ---------------------------------------------------------------- the answers, read alone

void test_a_folder_of_a_media_server() {
  // The pieces are small on purpose: a mark written out is cut between two of them.
  Read r(net::Kind::Dlna, kControl, browseAnswer(kFolderDidl, 3), 5);
  TEST_ASSERT_TRUE(r.whole);
  TEST_ASSERT_EQUAL_UINT(3, r.count());
  TEST_ASSERT_EQUAL_UINT(3, r.page.walked);
  TEST_ASSERT_EQUAL_UINT32(3, r.page.total);
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"d\",\"t\":\"Rock & Blues\",\"i\":\"64$1\",\"n\":\"12\"}"));
  // The address that is sound, not the picture before it; its marks as they are.
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"a\",\"t\":\"Sultans of Swing\",\"u\":\"http://192.168.1.20:8200/MediaItems/21.mp3?a=1&b=2\","
                               "\"n\":\"Dire Straits\",\"l\":\"http://192.168.1.20:8200/AlbumArt/7-21.jpg\",\"s\":347}"));
  // A film is for the television: its kind says so.
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"v\",\"t\":\"Gita al mare\",\"u\":\"http://192.168.1.20:8200/MediaItems/9.mp4\"}"));
  TEST_ASSERT_TRUE(JsonValue::parse(StringView(r.text.c_str(), r.text.size())).valid());
  // A server that does not write the list out but wraps it: read the same.
  std::string wrapped = "<s:Envelope><s:Body><u:BrowseResponse><Result><![CDATA[<DIDL-Lite>";
  wrapped += kFolderDidl;
  wrapped += "</DIDL-Lite>]]></Result><TotalMatches>3</TotalMatches></u:BrowseResponse></s:Body></s:Envelope>";
  Read w(net::Kind::Dlna, kControl, wrapped, 64);
  TEST_ASSERT_EQUAL_UINT(3, w.count());
  TEST_ASSERT_TRUE(has(w.text, "\"t\":\"Rock & Blues\""));
}

// A page with little room: it stops where it is full, and says where the next one starts.
void test_a_page_that_fills() {
  std::string didl;
  char one[400];
  for (int i = 0; i < 30; ++i) {
    snprintf(one, sizeof(one),
             "<item id=\"t%d\"><dc:title>Traccia numero %d</dc:title><upnp:class>object.item.audioItem.musicTrack</upnp:class>"
             "<res protocolInfo=\"http-get:*:audio/flac:*\">http://192.168.1.20:8200/MediaItems/%d.flac</res></item>",
             i, i, i);
    didl += one;
  }
  Read r(net::Kind::Dlna, kControl, browseAnswer(didl, 30), 100, 0, 1200);
  TEST_ASSERT_FALSE(r.whole);
  TEST_ASSERT_TRUE(r.page.more);
  TEST_ASSERT_TRUE(r.count() >= 3 && r.count() < 30);
  TEST_ASSERT_EQUAL_UINT(r.count(), r.page.walked);
  TEST_ASSERT_TRUE(has(r.text, "Traccia numero 0"));
  TEST_ASSERT_TRUE(JsonValue::parse(StringView(r.text.c_str(), r.text.size())).valid());
}

void test_the_description_of_a_media_server() {
  Read r(net::Kind::Auto, kDesc, kServerDesc, 9);
  TEST_ASSERT_TRUE(r.reader.kind() == net::Kind::Server);
  TEST_ASSERT_EQUAL_UINT(1, r.count());
  // The address of the folders, not the one of the service before it.
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"s\",\"t\":\"NAS di casa\",\"u\":\"http://192.168.1.20:8200/ctl/ContentDir\","
                               "\"n\":\"192.168.1.20:8200\"}"));
  // A device that is not a media server: nothing.
  Read tv(net::Kind::Server, "http://192.168.1.9:1400/xml/desc.xml",
          "<root xmlns=\"urn:schemas-upnp-org:device-1-0\"><device><friendlyName>TV</friendlyName><serviceList><service>"
          "<serviceType>urn:schemas-upnp-org:service:AVTransport:1</serviceType><controlURL>/avt</controlURL></service>"
          "</serviceList></device></root>");
  TEST_ASSERT_EQUAL_UINT(0, tv.count());
}

void test_the_index_of_a_folder_on_the_web() {
  // As Apache writes it: links that sort, the folder above, folders, files.
  const char* apache =
      "<!DOCTYPE HTML PUBLIC \"-//W3C//DTD HTML 3.2 Final//EN\"><html><head><title>Index of /musica</title></head><body>"
      "<h1>Index of /musica</h1><table><tr><th><a href=\"?C=N;O=D\">Name</a></th><th><a href=\"?C=M;O=A\">Last modified</a></th></tr>"
      "<tr><td><a href=\"/\">Parent Directory</a></td></tr>"
      "<tr><td><a href=\"Pink%20Floyd/\">Pink Floyd/</a></td></tr>"
      "<tr><td><a href=\"01%20-%20Intro.mp3\">01 - Intro.mp3</a></td><td>2026-01-02 10:00</td><td>4.1M</td></tr>"
      "<tr><td><a href=\"copertina.jpg\">copertina.jpg</a></td></tr>"
      "<tr><td><a href=\"/musica/lista.m3u\">lista.m3u</a></td></tr>"
      "<tr><td><a href=\"http://altro.example/dischi/\">altrove</a></td></tr>"
      "</table></body></html>";
  Read r(net::Kind::Auto, "http://192.168.1.20/musica/", apache);
  TEST_ASSERT_TRUE(r.reader.kind() == net::Kind::Web);
  TEST_ASSERT_EQUAL_STRING("Index of /musica", r.page.title);
  TEST_ASSERT_EQUAL_UINT(3, r.count());
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"d\",\"t\":\"Pink Floyd\",\"u\":\"http://192.168.1.20/musica/Pink%20Floyd/\"}"));
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"a\",\"t\":\"01 - Intro.mp3\",\"u\":\"http://192.168.1.20/musica/01%20-%20Intro.mp3\"}"));
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"l\",\"t\":\"lista.m3u\",\"u\":\"http://192.168.1.20/musica/lista.m3u\"}"));
  TEST_ASSERT_FALSE(has(r.text, "Parent"));
  TEST_ASSERT_FALSE(has(r.text, "altrove"));
  // A folder asked without its last slash: what is beside its files is inside it.
  Read bare(net::Kind::Web, "http://192.168.1.20:8000/musica",
            "<html><body><ul><li><a href=\"Album/\">Album/</a></li><li><a href=\"uno.ogg\">uno.ogg</a></li></ul></body></html>");
  TEST_ASSERT_TRUE(has(bare.text, "\"u\":\"http://192.168.1.20:8000/musica/Album/\""));
  TEST_ASSERT_TRUE(has(bare.text, "\"u\":\"http://192.168.1.20:8000/musica/uno.ogg\""));
  // The second page: the entries before it are passed over.
  Read second(net::Kind::Web, "http://192.168.1.20/musica/", apache, 50, 2);
  TEST_ASSERT_EQUAL_UINT(1, second.count());
  TEST_ASSERT_TRUE(has(second.text, "lista.m3u"));
}

void test_the_episodes_of_a_podcast() {
  Read r(net::Kind::Auto, "https://feeds.example.org/scienza.xml", kFeed, 11);
  TEST_ASSERT_TRUE(r.reader.kind() == net::Kind::Feed);
  TEST_ASSERT_EQUAL_STRING("Il podcast della scienza", r.page.title);
  TEST_ASSERT_EQUAL_STRING("https://cdn.example.org/scienza.jpg", r.page.image);
  TEST_ASSERT_EQUAL_UINT(2, r.count());
  // The address of the episode, not the link inside its long text.
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"a\",\"t\":\"Episodio 2: i buchi neri\",\"u\":\"https://cdn.example.org/ep2.mp3?x=1&y=2\","
                               "\"n\":\"06 Oct 2026\",\"s\":3723}"));
  TEST_ASSERT_TRUE(has(r.text, "{\"k\":\"a\",\"t\":\"Episodio 1\",\"u\":\"https://cdn.example.org/ep1.mp3\",\"s\":754}"));
  TEST_ASSERT_FALSE(has(r.text, "altro.mp3"));
  // An episode with a text longer than the window: its address is still read.
  std::string big = "<rss><channel><title>Lungo</title><item><title>Uno</title><content:encoded><![CDATA[";
  big.append(9000, 'x');
  big += "]]></content:encoded><enclosure url=\"http://a.example/1.mp3\"/></item></channel></rss>";
  Read l(net::Kind::Feed, "http://a.example/feed", big, 300);
  TEST_ASSERT_EQUAL_UINT(1, l.count());
  TEST_ASSERT_TRUE(has(l.text, "\"t\":\"Uno\",\"u\":\"http://a.example/1.mp3\""));
  // Atom: the link that says it is what the entry carries.
  Read atom(net::Kind::Auto, "http://a.example/atom",
            "<?xml version=\"1.0\"?><feed xmlns=\"http://www.w3.org/2005/Atom\"><title>Atomico</title><entry><title>Primo</title>"
            "<link rel=\"alternate\" href=\"http://a.example/primo.html\"/>"
            "<link rel=\"enclosure\" type=\"audio/mpeg\" href=\"http://a.example/primo.mp3\"/>"
            "<updated>2026-10-01T08:00:00Z</updated><summary type=\"html\">testo</summary></entry></feed>");
  TEST_ASSERT_TRUE(has(atom.text, "{\"k\":\"a\",\"t\":\"Primo\",\"u\":\"http://a.example/primo.mp3\",\"n\":\"2026-10-01\"}"));
}

void test_playlists() {
  Read m3u(net::Kind::Auto, "http://192.168.1.20/musica/lista.m3u",
           "\xEF\xBB\xBF#EXTM3U\r\n#EXTINF:215,Artista - Titolo\r\nAlbum/01.mp3\r\n\r\n# un commento\r\n"
           "http://stream.example.org/live\r\nC:\\Musica\\locale.mp3\r\n/altro/02.flac\r\nsub/altra.m3u");
  TEST_ASSERT_TRUE(m3u.reader.kind() == net::Kind::List);
  TEST_ASSERT_EQUAL_UINT(4, m3u.count());
  TEST_ASSERT_TRUE(has(m3u.text, "{\"k\":\"a\",\"t\":\"Artista - Titolo\",\"u\":\"http://192.168.1.20/musica/Album/01.mp3\",\"s\":215}"));
  TEST_ASSERT_TRUE(has(m3u.text, "{\"k\":\"a\",\"t\":\"live\",\"u\":\"http://stream.example.org/live\"}"));
  TEST_ASSERT_TRUE(has(m3u.text, "{\"k\":\"a\",\"t\":\"02.flac\",\"u\":\"http://192.168.1.20/altro/02.flac\"}"));
  TEST_ASSERT_TRUE(has(m3u.text, "{\"k\":\"l\",\"t\":\"altra.m3u\",\"u\":\"http://192.168.1.20/musica/sub/altra.m3u\"}"));
  TEST_ASSERT_FALSE(has(m3u.text, "locale"));
  Read pls(net::Kind::Auto, "http://radio.example/ascolta.pls",
           "[playlist]\nNumberOfEntries=2\nFile1=http://s1.example/a\nTitle1=Canale uno\nLength1=-1\nFile2=http://s2.example/b\n");
  TEST_ASSERT_EQUAL_UINT(2, pls.count());
  TEST_ASSERT_TRUE(has(pls.text, "{\"k\":\"a\",\"t\":\"Canale uno\",\"u\":\"http://s1.example/a\"}"));
  TEST_ASSERT_TRUE(has(pls.text, "{\"k\":\"a\",\"t\":\"b\",\"u\":\"http://s2.example/b\"}"));
  // The pieces of a stream are not a list: the address itself plays.
  Read hls(net::Kind::Auto, "http://tv.example/live.m3u8",
           "#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:6\n#EXTINF:6.0,\nseg1.aac\n");
  TEST_ASSERT_TRUE(hls.reader.kind() == net::Kind::Audio);
  TEST_ASSERT_EQUAL_UINT(0, hls.count());
}

void test_what_an_answer_is() {
  // Sound: by its first bytes, or by what the server says, and nothing more is read.
  Read mp3(net::Kind::Auto, "http://a.example/x", std::string("ID3\x04\x00\x00\x00\x00\x10\x00", 10) + std::string(400, 'a'), 64);
  TEST_ASSERT_TRUE(mp3.reader.kind() == net::Kind::Audio);
  TEST_ASSERT_FALSE(mp3.whole);
  Read stream(net::Kind::Auto, "http://a.example/live", std::string(600, '\x01'), 64, 0, 8192, "audio/mpeg");
  TEST_ASSERT_TRUE(stream.reader.kind() == net::Kind::Audio);
  TEST_ASSERT_FALSE(stream.whole);
  Read list(net::Kind::Auto, "http://a.example/x", "http://s.example/1\nhttp://s.example/2\n", 64, 0, 8192, "audio/x-mpegurl");
  TEST_ASSERT_TRUE(list.reader.kind() == net::Kind::List);
  TEST_ASSERT_EQUAL_UINT(2, list.count());
  Read json(net::Kind::Auto, "http://a.example/x", "{\"ok\":true}");
  TEST_ASSERT_TRUE(json.reader.kind() == net::Kind::Unknown);
  // A page that asks not to be shown inside another one says so in its headers: told, because
  // the television shows a page so. Any other rule of a page is not that.
  TEST_ASSERT_FALSE(json.reader.alone());
  json.reader.header("content-security-policy", "default-src 'self'");
  TEST_ASSERT_FALSE(json.reader.alone());
  json.reader.header("x-frame-options", "SAMEORIGIN");
  TEST_ASSERT_TRUE(json.reader.alone());
  Read framed(net::Kind::Auto, "http://a.example/x", "<html><body>ok</body></html>");
  framed.reader.header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
  TEST_ASSERT_TRUE(framed.reader.alone());
  // The pieces of an address.
  char out[80];
  TEST_ASSERT_TRUE(net::resolve("http://h:81/a/b/c.m3u?x=1", "../d.mp3", out, sizeof(out)));
  TEST_ASSERT_EQUAL_STRING("http://h:81/a/b/../d.mp3", out);
  TEST_ASSERT_TRUE(net::resolve("http://h:81/a/b/", "//cdn.example/x.mp3", out, sizeof(out)));
  TEST_ASSERT_EQUAL_STRING("http://cdn.example/x.mp3", out);
  TEST_ASSERT_TRUE(net::resolve("http://h", "x.mp3", out, sizeof(out)));
  TEST_ASSERT_EQUAL_STRING("http://h/x.mp3", out);
  TEST_ASSERT_FALSE(net::resolve("http://h/", "a-name-too-long-for-its-room.mp3", out, 20));
  TEST_ASSERT_EQUAL_CHAR('a', net::kindOf("http://h/a/b.MP3?token=1"));
  TEST_ASSERT_EQUAL_CHAR('l', net::kindOf("http://h/a/b.pls"));
  TEST_ASSERT_EQUAL_CHAR(0, net::kindOf("http://h.example/folder/"));
  TEST_ASSERT_EQUAL_UINT32(3723, net::secondsOf("1:02:03.500"));
  char text[64] = "  Caff&egrave; &amp; t&#232; &#x1F3B5;  <b>ora</b> ";
  net::plain(text);
  TEST_ASSERT_EQUAL_STRING("Caff&egrave; & t\xC3\xA8 \xF0\x9F\x8E\xB5 ora", text);
}

// A list of television: its groups with how many channels each, the channels of one, the ones
// with a word in their name. A list without groups gives its channels at once.
void test_a_list_of_television() {
  const std::string list =
      "#EXTM3U x-tvg-url=\"http://epg.example/guide.xml\"\n"
      "#EXTINF:-1 tvg-id=\"Rai1.it\" tvg-logo=\"https://img.example/rai1.png\" group-title=\"Generali\",Rai 1\n"
      "#EXTVLCOPT:http-user-agent=Mozilla\n"
      "https://tv.example/rai1/index.m3u8\n"
      "#EXTINF:-1 tvg-id=\"News.it\" group-title=\"News, meteo\" tvg-logo=\"https://img.example/n.png\",Notizie 24, in diretta\n"
      "http://tv.example/news.ts\n"
      "#EXTINF:-1 tvg-id=\"Rai2.it\" group-title=\"Generali\",Rai 2\n"
      "https://tv.example/rai2/index.m3u8\n"
      "#EXTINF:-1 tvg-id=\"x\" group-title=\"\",Senza gruppo\n"
      "http://tv.example/x\n"
      "#EXTINF:-1 tvg-id=\"y\" group-title=\"Telecamere\",Solo RTSP\n"
      "rtsp://192.168.1.60:554/stream1\n";
  // Without a table for the groups, its channels one after the other.
  Read all(net::Kind::Auto, "http://tv.example/lista.m3u", list, 13);
  TEST_ASSERT_TRUE(all.reader.kind() == net::Kind::Iptv);
  TEST_ASSERT_EQUAL_UINT(5, all.count());
  // An address that does not travel by http stays as it is: the page says why it does not show.
  TEST_ASSERT_TRUE(has(all.text, "\"t\":\"Solo RTSP\",\"u\":\"rtsp://192.168.1.60:554/stream1\""));
  char table[512];
  const auto ask = [&](const char* what, net::Kind kind, uint16_t from = 0) {
    static char window[4096], out[8192];
    static net::Page page;
    net::Reader reader;
    page.begin(out, sizeof(out), from);
    reader.begin(kind, "http://tv.example/lista.m3u", &page, window, sizeof(window));
    reader.filter(what, table, sizeof(table));
    for (size_t at = 0; at < list.size(); at += 9) {
      if (!reader.feed(reinterpret_cast<const uint8_t*>(list.data()) + at, list.size() - at < 9 ? list.size() - at : 9)) break;
    }
    reader.end();
    TEST_ASSERT_TRUE(reader.kind() == net::Kind::Iptv);
    return std::string("[") + out + "]";
  };
  // Told by itself what it is, from what its channels say of themselves.
  std::string r = ask("", net::Kind::Auto);
  TEST_ASSERT_EQUAL_STRING("[{\"k\":\"g\",\"t\":\"Generali\",\"n\":\"2\"},{\"k\":\"g\",\"t\":\"News, meteo\",\"n\":\"1\"},"
                           "{\"k\":\"g\",\"t\":\"\",\"n\":\"1\"},{\"k\":\"g\",\"t\":\"Telecamere\",\"n\":\"1\"}]", r.c_str());
  r = ask("g:Generali", net::Kind::Iptv);
  TEST_ASSERT_EQUAL_STRING("[{\"k\":\"c\",\"t\":\"Rai 1\",\"u\":\"https://tv.example/rai1/index.m3u8\",\"n\":\"Generali\","
                           "\"l\":\"https://img.example/rai1.png\"},{\"k\":\"c\",\"t\":\"Rai 2\","
                           "\"u\":\"https://tv.example/rai2/index.m3u8\",\"n\":\"Generali\"}]", r.c_str());
  // The name is what follows the first comma outside what a channel says of itself.
  r = ask("q:notizie", net::Kind::Iptv);
  TEST_ASSERT_EQUAL_STRING("[{\"k\":\"c\",\"t\":\"Notizie 24, in diretta\",\"u\":\"http://tv.example/news.ts\","
                           "\"n\":\"News, meteo\",\"l\":\"https://img.example/n.png\"}]", r.c_str());
  r = ask("g:", net::Kind::Iptv);
  TEST_ASSERT_TRUE(has(r, "Senza gruppo"));
  TEST_ASSERT_FALSE(has(r, "Rai"));
  // The second page of a group.
  r = ask("g:Generali", net::Kind::Iptv, 1);
  TEST_ASSERT_FALSE(has(r, "Rai 1"));
  TEST_ASSERT_TRUE(has(r, "Rai 2"));
  // As TVHeadend writes it: no groups, the picture with another name. Its channels at once.
  Read tvh(net::Kind::Iptv, "http://192.168.1.9:9981/playlist/channels.m3u",
           "#EXTM3U\n#EXTINF:-1 logo=\"http://192.168.1.9:9981/imagecache/12\" tvg-id=\"abc\" tvg-chno=\"1\",Rai 1 HD\n"
           "http://192.168.1.9:9981/stream/channelid/123?profile=pass\n#EXTINF:-1 tvg-id=\"def\" tvg-chno=\"2\",Rai 2 HD\n"
           "http://192.168.1.9:9981/stream/channelid/124?profile=pass\n");
  TEST_ASSERT_EQUAL_UINT(2, tvh.count());
  TEST_ASSERT_TRUE(has(tvh.text, "{\"k\":\"c\",\"t\":\"Rai 1 HD\",\"u\":\"http://192.168.1.9:9981/stream/channelid/123?profile=pass\","
                                 "\"l\":\"http://192.168.1.9:9981/imagecache/12\"}"));
}

// What is not to read but to show: told by what the server says, or by its first bytes.
void test_cameras_pictures_and_films() {
  Read cam(net::Kind::Auto, "http://192.168.1.60:81/stream", std::string(900, 'x'), 64, 0, 8192, "multipart/x-mixed-replace;boundary=123456789");
  TEST_ASSERT_TRUE(cam.reader.kind() == net::Kind::Mjpeg);
  TEST_ASSERT_FALSE(cam.whole);
  Read shot(net::Kind::Auto, "http://192.168.1.60/capture", std::string(900, 'x'), 64, 0, 8192, "image/jpeg");
  TEST_ASSERT_TRUE(shot.reader.kind() == net::Kind::Photo);
  Read film(net::Kind::Auto, "http://192.168.1.20/v", std::string(900, 'x'), 64, 0, 8192, "video/mp4");
  TEST_ASSERT_TRUE(film.reader.kind() == net::Kind::Video);
  // A server that says nothing of what it gives.
  Read jpeg(net::Kind::Auto, "http://cam.example/now", std::string("\xFF\xD8\xFF\xE0\x00\x10JFIF", 10) + std::string(400, '\x07'), 64);
  TEST_ASSERT_TRUE(jpeg.reader.kind() == net::Kind::Photo);
  Read mp4(net::Kind::Auto, "http://nas.example/f", std::string("\x00\x00\x00\x20""ftypisom", 12) + std::string(400, '\x00'), 64);
  TEST_ASSERT_TRUE(mp4.reader.kind() == net::Kind::Video);
  Read parts(net::Kind::Auto, "http://cam.example/v", "--frame\r\nContent-Type: image/jpeg\r\nContent-Length: 9000\r\n\r\n" + std::string(400, '\x07'), 64);
  TEST_ASSERT_TRUE(parts.reader.kind() == net::Kind::Mjpeg);
  // A folder on the web with films, and a playlist with one: each with its kind.
  Read folder(net::Kind::Web, "http://192.168.1.20/video/",
              "<html><body><a href=\"Vacanze%202025.mp4\">Vacanze 2025.mp4</a><a href=\"canzone.mp3\">canzone.mp3</a>"
              "<a href=\"diretta.m3u8\">diretta.m3u8</a><a href=\"foto.jpg\">foto.jpg</a></body></html>");
  TEST_ASSERT_EQUAL_UINT(3, folder.count());
  TEST_ASSERT_TRUE(has(folder.text, "{\"k\":\"v\",\"t\":\"Vacanze 2025.mp4\",\"u\":\"http://192.168.1.20/video/Vacanze%202025.mp4\"}"));
  TEST_ASSERT_TRUE(has(folder.text, "{\"k\":\"a\",\"t\":\"canzone.mp3\""));
  TEST_ASSERT_TRUE(has(folder.text, "{\"k\":\"v\",\"t\":\"diretta.m3u8\""));
  TEST_ASSERT_EQUAL_CHAR('v', net::kindOf("http://h/a/film.MKV"));
}

// ---------------------------------------------------------------- the favourites and the places

void test_favourites_are_kept() {
  Box box;
  TEST_ASSERT_TRUE(box.command("fav.set", "{\"id\":\"r6b0c9901ae104f5e\",\"name\":\"Rai Radio 2\","
                                          "\"url\":\"https://icestreaming.rai.it/2.mp3\",\"cat\":\"Italia\"}") == Status::Ok);
  TEST_ASSERT_TRUE(box.command("fav.set", "{\"id\":\"r6b0c9901ae104f5e\",\"logo\":\"https://example.com/rai2.png\","
                                          "\"info\":\"IT \xC2\xB7 pop\"}") == Status::Ok);
  TEST_ASSERT_TRUE(box.command("fav.set", "{\"id\":\"a2\",\"name\":\"Due\",\"url\":\"http://a.example/2\",\"cat\":\"Italia\"}") == Status::Ok);
  const char* field = nullptr;
  TEST_ASSERT_TRUE(box.command("fav.set", "{\"id\":\"a3\",\"name\":\"Tre\",\"url\":\"ftp://a.example/3\"}", &field) == Status::Invalid);
  TEST_ASSERT_EQUAL_STRING("url", field);
  TEST_ASSERT_TRUE(box.command("cat.rename", "{\"from\":\"Italia\",\"to\":\"Casa\"}") == Status::Ok);
  std::string r = box.result("favs", "{}");
  TEST_ASSERT_TRUE(has(r, "\"count\":2"));
  TEST_ASSERT_TRUE(has(r, "{\"i\":\"r6b0c9901ae104f5e\",\"n\":\"Rai Radio 2\",\"u\":\"https://icestreaming.rai.it/2.mp3\","
                          "\"c\":\"Casa\",\"l\":\"https://example.com/rai2.png\",\"t\":\"IT \xC2\xB7 pop\"}"));
  TEST_ASSERT_TRUE(box.command("fav.remove", "{\"id\":\"a2\"}") == Status::Ok);
  TEST_ASSERT_TRUE(box.command("fav.remove", "{\"id\":\"a2\"}") == Status::NotFound);
  TEST_ASSERT_TRUE(box.sys.command("sys.modules", "restart", "{\"module\":\"espwebmedia\"}") == Status::Ok);
  box.sys.advance(500);
  Doc doc(box.sys.kernel(), kTarget);
  TEST_ASSERT_EQUAL_INT(1, doc.v["favs"].asInt());
  // More than the free radio keeps.
  TEST_ASSERT_TRUE(doc.v["max"].asInt() >= 40);
  TEST_ASSERT_TRUE(has(box.result("favs", "{}"), "Rai Radio 2"));
}

// As many as the board keeps, and not one more; the list comes a page at a time, each once.
void test_the_list_in_pages_and_its_limit() {
  Box box;
  Doc doc(box.sys.kernel(), kTarget);
  const int most = static_cast<int>(doc.v["max"].asInt());
  char args[400];
  for (int i = 0; i < most; ++i) {
    snprintf(args, sizeof(args),
             "{\"id\":\"n%d\",\"name\":\"Stazione numero %d\","
             "\"url\":\"https://stream.example.org/a/long/address/of/a/station/that/goes/on/and/on/%d/stream.mp3\"}",
             i, i, i);
    TEST_ASSERT_TRUE(box.command("fav.set", args) == Status::Ok);
  }
  TEST_ASSERT_TRUE(box.command("fav.set", "{\"id\":\"more\",\"name\":\"Una di troppo\",\"url\":\"http://a.example/x\"}") ==
                   Status::NoMem);
  TEST_ASSERT_TRUE(box.command("fav.set", "{\"id\":\"n0\",\"cat\":\"Prima\"}") == Status::Ok);
  int seen = 0, pages = 0;
  int64_t from = 0;
  while (from >= 0 && pages < 300) {
    snprintf(args, sizeof(args), "{\"from\":%d}", static_cast<int>(from));
    const std::string r = box.result("favs", args);
    const JsonValue v = JsonValue::parse(StringView(r.c_str(), r.size()));
    TEST_ASSERT_EQUAL_INT(most, v["count"].asInt());
    const JsonValue list = v["favs"];
    for (size_t i = 0; i < list.size(); ++i) {
      char id[24] = "";
      list.at(i)["i"].getString(id, sizeof(id));
      char want[24];
      snprintf(want, sizeof(want), "n%d", seen);
      TEST_ASSERT_EQUAL_STRING(want, id);
      ++seen;
    }
    from = v["next"].asInt(-1);
    ++pages;
  }
  TEST_ASSERT_EQUAL_INT(most, seen);
  TEST_ASSERT_TRUE(pages > 1);
}

// A board that had the free radio: its favourites are there at the first start, once.
void test_the_favourites_of_the_free_radio_are_taken() {
  Box box;
  const char* old = "{\"i\":\"sgroovesalad\",\"n\":\"Groove Salad\",\"u\":\"https://ice1.somafm.com/groovesalad-128-mp3\",\"c\":\"Calma\"}\n"
                    "{\"i\":\"a1\",\"n\":\"Uno\",\"u\":\"http://a.example/1\"}\n";
  TEST_ASSERT_TRUE(box.files().writeFile("/espradio/favs.jsonl", StringView(old)) == Status::Ok);
  TEST_ASSERT_TRUE(box.sys.command("sys.modules", "restart", "{\"module\":\"espwebmedia\"}") == Status::Ok);
  box.sys.advance(500);
  std::string r = box.result("favs", "{}");
  TEST_ASSERT_TRUE(has(r, "\"count\":2"));
  TEST_ASSERT_TRUE(has(r, "Groove Salad"));
  TEST_ASSERT_TRUE(box.sys.logHas("favourites of EspRadio taken: 2"));
  // What is removed here stays removed: the file of the free radio is not read again.
  TEST_ASSERT_TRUE(box.command("fav.remove", "{\"id\":\"a1\"}") == Status::Ok);
  TEST_ASSERT_TRUE(box.sys.command("sys.modules", "restart", "{\"module\":\"espwebmedia\"}") == Status::Ok);
  box.sys.advance(500);
  TEST_ASSERT_TRUE(has(box.result("favs", "{}"), "\"count\":1"));
}

void test_the_places_of_the_player() {
  Box box;
  TEST_ASSERT_TRUE(box.command("place.set", "{\"id\":\"p1\",\"name\":\"Scienza\",\"url\":\"https://feeds.example.org/scienza.xml\","
                                            "\"kind\":\"feed\"}") == Status::Ok);
  TEST_ASSERT_TRUE(box.command("place.set", "{\"id\":\"p2\",\"name\":\"Musica del NAS\",\"url\":\"http://192.168.1.20/musica/\"}") ==
                   Status::Ok);
  const char* field = nullptr;
  TEST_ASSERT_TRUE(box.command("place.set", "{\"id\":\"p3\",\"name\":\"Cartella\",\"url\":\"smb://nas/musica\"}", &field) ==
                   Status::Invalid);
  TEST_ASSERT_EQUAL_STRING("url", field);
  TEST_ASSERT_TRUE(box.command("place.set", "{\"id\":\"p3\",\"name\":\"X\",\"url\":\"http://a.example/\",\"kind\":\"altro\"}", &field) ==
                   Status::Invalid);
  TEST_ASSERT_EQUAL_STRING("kind", field);
  // The same id: the place changes, it is not another one.
  TEST_ASSERT_TRUE(box.command("place.set", "{\"id\":\"p2\",\"name\":\"Musica\",\"url\":\"http://192.168.1.20/musica/\","
                                            "\"kind\":\"web\"}") == Status::Ok);
  std::string r = box.result("places", "{}");
  TEST_ASSERT_TRUE(has(r, "\"count\":2"));
  TEST_ASSERT_TRUE(has(r, "{\"i\":\"p1\",\"n\":\"Scienza\",\"u\":\"https://feeds.example.org/scienza.xml\",\"k\":\"feed\"}"));
  TEST_ASSERT_TRUE(has(r, "{\"i\":\"p2\",\"n\":\"Musica\",\"u\":\"http://192.168.1.20/musica/\",\"k\":\"web\"}"));
  TEST_ASSERT_TRUE(box.command("place.remove", "{\"id\":\"p1\"}") == Status::Ok);
  TEST_ASSERT_TRUE(box.sys.command("sys.modules", "restart", "{\"module\":\"espwebmedia\"}") == Status::Ok);
  box.sys.advance(500);
  Doc doc(box.sys.kernel(), kTarget);
  TEST_ASSERT_EQUAL_INT(1, doc.v["places"].asInt());
  const int most = static_cast<int>(doc.v["placesMax"].asInt());
  char args[200];
  for (int i = 1; i < most; ++i) {
    snprintf(args, sizeof(args), "{\"id\":\"q%d\",\"name\":\"Posto %d\",\"url\":\"http://a.example/%d/\"}", i, i, i);
    TEST_ASSERT_TRUE(box.command("place.set", args) == Status::Ok);
  }
  TEST_ASSERT_TRUE(box.command("place.set", "{\"id\":\"troppo\",\"name\":\"Uno di troppo\",\"url\":\"http://a.example/x/\"}") ==
                   Status::NoMem);
}

// ---------------------------------------------------------------- the network, asked by the module

void test_the_media_servers_are_found() {
  Box box;
  hal::SsdpHit nas;
  nas.ip = kNas;
  snprintf(nas.st, sizeof(nas.st), "%s", net::kMediaServer);
  snprintf(nas.location, sizeof(nas.location), "%s", kDesc);
  box.net().addSsdp(nas);
  box.net().addSsdp(nas);   // it answers twice, as they do
  hal::SsdpHit tv;
  tv.ip = hal::Ip4::of(192, 168, 1, 9);
  snprintf(tv.st, sizeof(tv.st), "urn:schemas-upnp-org:device:MediaRenderer:1");
  snprintf(tv.location, sizeof(tv.location), "http://192.168.1.9:1400/xml/desc.xml");
  box.net().addSsdp(tv);
  // One whose address does not fit what a search keeps: asked again alone, for the whole of it.
  const std::string longDesc = "http://192.168.1.30:2869/upnphost/udhisapi.dll?content=uuid:0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0";
  hal::SsdpHit pc;
  pc.ip = hal::Ip4::of(192, 168, 1, 30);
  snprintf(pc.st, sizeof(pc.st), "%s", net::kMediaServer);
  snprintf(pc.location, sizeof(pc.location), "%s", longDesc.c_str());
  TEST_ASSERT_TRUE(strlen(pc.location) < longDesc.size());
  box.net().addSsdp(pc);
  std::vector<std::string> asked;
  box.net().onUdp([&](hal::Ip4 ip, uint16_t port, const std::vector<uint8_t>& q) {
    asked.push_back(std::string(q.begin(), q.end()));
    std::vector<uint8_t> none;
    if (port != 1900 || !(ip == hal::Ip4::of(192, 168, 1, 30))) return none;
    const std::string answer = "HTTP/1.1 200 OK\r\nCACHE-CONTROL: max-age=900\r\nST: " + std::string(net::kMediaServer) +
                               "\r\nLocation: " + longDesc + "\r\nSERVER: Microsoft-Windows/10.0 UPnP/1.0\r\n\r\n";
    return std::vector<uint8_t>(answer.begin(), answer.end());
  });
  box.web().when(kDesc, 200, kServerDesc);
  std::string wmp = kServerDesc;
  wmp.replace(wmp.find("NAS di casa"), 11, "PC di Anna: musica");
  box.web().when(longDesc.c_str(), 200, wmp);
  std::string found;
  TEST_ASSERT_TRUE(box.read("net.find", "{}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"state\":\"done\""));
  TEST_ASSERT_TRUE(has(found, "\"what\":\"find\""));
  TEST_ASSERT_TRUE(has(found, "\"count\":2"));
  TEST_ASSERT_TRUE(has(found, "{\"k\":\"s\",\"t\":\"NAS di casa\",\"u\":\"http://192.168.1.20:8200/ctl/ContentDir\",\"n\":\"192.168.1.20:8200\"}"));
  TEST_ASSERT_TRUE(has(found, "{\"k\":\"s\",\"t\":\"PC di Anna: musica\",\"u\":\"http://192.168.1.30:2869/ctl/ContentDir\""));
  // Only who says to be a media server was asked its description, each once.
  size_t descriptions = 0;
  for (const auto& s : box.web().seen()) {
    TEST_ASSERT_FALSE(has(s.url, "192.168.1.9"));
    if (s.url == kDesc) ++descriptions;
  }
  TEST_ASSERT_EQUAL_UINT(1, descriptions);
  TEST_ASSERT_EQUAL_UINT(1, asked.size());
  TEST_ASSERT_TRUE(has(asked[0], "M-SEARCH * HTTP/1.1"));
  TEST_ASSERT_TRUE(has(asked[0], "MediaServer:1"));
  TEST_ASSERT_TRUE(box.sys.logHas("media servers in the network: 2"));
  // A network without one: found, with nothing in it.
  Box empty;
  TEST_ASSERT_TRUE(empty.read("net.find", "{}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"count\":0"));
  TEST_ASSERT_TRUE(has(found, "\"items\":[]"));
}

void test_a_folder_is_read_from_the_media_server() {
  Box box;
  box.web().when(kControl, 200, browseAnswer(kFolderDidl, 3));
  // Before any reading there is nothing to tell.
  TEST_ASSERT_TRUE(has(box.result("net.result", "{}"), "\"state\":\"idle\""));
  std::string found;
  char args[300];
  snprintf(args, sizeof(args), "{\"url\":\"%s\",\"kind\":\"dlna\",\"id\":\"64\"}", kControl);
  TEST_ASSERT_TRUE(box.read("net.open", args, found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"state\":\"done\""));
  TEST_ASSERT_TRUE(has(found, "\"kind\":\"dlna\""));
  TEST_ASSERT_TRUE(has(found, "\"count\":3"));
  TEST_ASSERT_TRUE(has(found, "\"total\":3"));
  TEST_ASSERT_FALSE(has(found, "\"next\""));
  TEST_ASSERT_TRUE(has(found, "\"t\":\"Rock & Blues\",\"i\":\"64$1\""));
  TEST_ASSERT_TRUE(has(found, "\"u\":\"http://192.168.1.20:8200/MediaItems/21.mp3?a=1&b=2\""));
  TEST_ASSERT_TRUE(JsonValue::parse(StringView(found.c_str(), found.size())).valid());
  // What was asked: the folder, as a media server wants it. A question that reads, nothing else.
  const hal::native::HttpSeen asked = box.web().seen().back();
  TEST_ASSERT_EQUAL_STRING("POST", asked.method.c_str());
  TEST_ASSERT_TRUE(has(asked.contentType, "text/xml"));
  TEST_ASSERT_TRUE(has(asked.body, "<ObjectID>64</ObjectID>"));
  TEST_ASSERT_TRUE(has(asked.body, "<BrowseFlag>BrowseDirectChildren</BrowseFlag>"));
  TEST_ASSERT_TRUE(has(asked.body, "<StartingIndex>0</StartingIndex>"));
  TEST_ASSERT_EQUAL_UINT(1, asked.headers.size());
  TEST_ASSERT_EQUAL_STRING("SOAPAction", asked.headers[0].first.c_str());
  TEST_ASSERT_TRUE(has(asked.headers[0].second, "ContentDirectory:1#Browse"));
  // The first folder of a server is "0"; the address may come before, alone, when the two do
  // not fit one command; a server that has more says where the next page starts.
  box.web().when(kControl, 200, browseAnswer(kFolderDidl, 80));
  snprintf(args, sizeof(args), "{\"url\":\"%s\"}", kControl);
  TEST_ASSERT_TRUE(box.command("net.at", args) == Status::Ok);
  TEST_ASSERT_TRUE(box.read("net.open", "{\"kind\":\"dlna\",\"from\":40}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(box.web().seen().back().body, "<ObjectID>0</ObjectID>"));
  TEST_ASSERT_TRUE(has(box.web().seen().back().body, "<StartingIndex>40</StartingIndex>"));
  TEST_ASSERT_TRUE(has(found, "\"from\":40"));
  TEST_ASSERT_TRUE(has(found, "\"next\":43"));
  // A server that is no more there, a folder it does not have.
  box.web().whenFails(kControl, Status::Timeout);
  snprintf(args, sizeof(args), "{\"url\":\"%s\",\"kind\":\"dlna\"}", kControl);
  TEST_ASSERT_TRUE(box.read("net.open", args, found) == Status::Timeout);
  TEST_ASSERT_TRUE(has(found, "\"state\":\"failed\""));
  TEST_ASSERT_TRUE(has(found, "\"error\":\"timeout\""));
  TEST_ASSERT_FALSE(has(found, "\"items\""));
}

void test_addresses_are_read_for_what_they_are() {
  Box box;
  std::string found;
  box.web().when("https://feeds.example.org/scienza.xml", 200, kFeed);
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"https://feeds.example.org/scienza.xml\"}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"kind\":\"feed\""));
  TEST_ASSERT_TRUE(has(found, "\"title\":\"Il podcast della scienza\""));
  TEST_ASSERT_TRUE(has(found, "\"image\":\"https://cdn.example.org/scienza.jpg\""));
  TEST_ASSERT_TRUE(has(found, "\"count\":2"));
  TEST_ASSERT_EQUAL_STRING("GET", box.web().seen().back().method.c_str());
  // The second page of the same: the episodes before it are passed over.
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"https://feeds.example.org/scienza.xml\",\"kind\":\"feed\",\"from\":1}", found) ==
                   Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"count\":1"));
  TEST_ASSERT_TRUE(has(found, "Episodio 1"));
  TEST_ASSERT_FALSE(has(found, "buchi neri"));
  // A site without a path is asked its first page; a folder gives its folders and its files.
  box.web().when("http://192.168.1.20/", 200,
                 "<html><head><title>Musica</title></head><body><a href=\"Album/\">Album/</a><a href=\"uno.mp3\">uno.mp3</a></body></html>");
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://192.168.1.20\"}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"kind\":\"web\""));
  TEST_ASSERT_TRUE(has(found, "{\"k\":\"d\",\"t\":\"Album\",\"u\":\"http://192.168.1.20/Album/\"}"));
  TEST_ASSERT_TRUE(has(found, "{\"k\":\"a\",\"t\":\"uno.mp3\",\"u\":\"http://192.168.1.20/uno.mp3\"}"));
  // Sound: said, and left to the page that plays it. Something else: said too, with nothing.
  box.web().when("http://stream.example.org/live", 200, std::string("ID3\x04", 4) + std::string(4000, 'a'));
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://stream.example.org/live\"}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"kind\":\"audio\""));
  TEST_ASSERT_TRUE(has(found, "\"count\":0"));
  box.web().when("http://api.example.org/x", 200, "{\"ok\":true}");
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://api.example.org/x\"}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"kind\":\"none\""));
  // Not there, not allowed, not an address.
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://192.168.1.20/niente/\"}", found) == Status::NotFound);
  TEST_ASSERT_TRUE(has(found, "\"error\":\"not_found\""));
  TEST_ASSERT_TRUE(has(found, "\"http\":404"));
  box.web().when("http://192.168.1.20/privata/", 401, "");
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://192.168.1.20/privata/\"}", found) == Status::Denied);
  const char* field = nullptr;
  TEST_ASSERT_TRUE(box.command("net.open", "{\"url\":\"smb://nas/musica\"}", &field) == Status::Invalid);
  TEST_ASSERT_EQUAL_STRING("url", field);
  // The module asks the network only when it is told to: after all this, nothing more leaves.
  const size_t sent = box.web().count();
  const unsigned questions = box.net().calls();
  box.sys.advance(200000);
  TEST_ASSERT_EQUAL_UINT(sent, box.web().count());
  TEST_ASSERT_EQUAL_UINT(questions, box.net().calls());
  // And the memory of the readings went back: what was found is no more.
  TEST_ASSERT_TRUE(has(box.result("net.result", "{}"), "\"state\":\"idle\""));
}

// A list of television through the module, a camera told for what it is, the kinds of the places.
void test_television_and_cameras_through_the_module() {
  Box box;
  std::string found;
  box.web().when("http://192.168.1.9:9981/playlist/channels.m3u", 200,
                 "#EXTM3U\n#EXTINF:-1 tvg-logo=\"http://192.168.1.9/l/1.png\" group-title=\"Rai\",Rai 1\nhttp://192.168.1.9:9981/stream/1\n"
                 "#EXTINF:-1 group-title=\"Rai\",Rai 2\nhttp://192.168.1.9:9981/stream/2\n"
                 "#EXTINF:-1 group-title=\"Sport\",Sport Uno\nhttp://192.168.1.9:9981/stream/3\n");
  // Nobody says what the address is: a list of television, with its groups.
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://192.168.1.9:9981/playlist/channels.m3u\"}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"kind\":\"iptv\""));
  TEST_ASSERT_TRUE(has(found, "\"items\":[{\"k\":\"g\",\"t\":\"Rai\",\"n\":\"2\"},{\"k\":\"g\",\"t\":\"Sport\",\"n\":\"1\"}]"));
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://192.168.1.9:9981/playlist/channels.m3u\",\"kind\":\"iptv\",\"id\":\"g:Rai\"}",
                            found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"count\":2"));
  TEST_ASSERT_TRUE(has(found, "{\"k\":\"c\",\"t\":\"Rai 1\",\"u\":\"http://192.168.1.9:9981/stream/1\",\"n\":\"Rai\",\"l\":\"http://192.168.1.9/l/1.png\"}"));
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://192.168.1.9:9981/playlist/channels.m3u\",\"kind\":\"iptv\",\"id\":\"q:sport\"}",
                            found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"count\":1"));
  TEST_ASSERT_TRUE(has(found, "Sport Uno"));
  // A list that is not there: the server answers with an error and with a page of its own, and
  // the lines of that page are not channels. The same for a page given where a list was asked.
  const char* page = "<!DOCTYPE html>\n<html>\n<head>\n<style>\n  li { display: table-cell; font-weight: bold; width: 1%; }\n"
                     "  a { color: #4183c4; }\n</style>\n</head>\n<body>\n<h1>404</h1>\n<p>File not found</p>\n</body>\n</html>\n";
  box.web().when("http://lists.example.org/countries/gb.m3u", 404, page);
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://lists.example.org/countries/gb.m3u\",\"kind\":\"iptv\"}", found) ==
                   Status::NotFound);
  TEST_ASSERT_TRUE(has(found, "\"error\":\"not_found\""));
  TEST_ASSERT_FALSE(has(found, "table-cell"));
  box.web().when("http://lists.example.org/login.m3u", 200, page);
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://lists.example.org/login.m3u\",\"kind\":\"iptv\"}", found) == Status::NotFound);
  TEST_ASSERT_FALSE(has(found, "table-cell"));
  // A picture: told, and not read.
  box.web().when("http://192.168.1.60/capture", 200, std::string("\xFF\xD8\xFF\xE0", 4) + std::string(3000, '\x05'));
  TEST_ASSERT_TRUE(box.read("net.open", "{\"url\":\"http://192.168.1.60/capture\"}", found) == Status::Ok);
  TEST_ASSERT_TRUE(has(found, "\"kind\":\"photo\""));
  TEST_ASSERT_TRUE(has(found, "\"count\":0"));
  // The kinds a place can be: of the player and of the television.
  const char* kinds[] = {"iptv", "mjpeg", "photo", "video", "page", "sc", "audio", "dlna", "web", "feed", "list"};
  char args[200];
  int n = 0;
  for (const char* kind : kinds) {
    snprintf(args, sizeof(args), "{\"id\":\"k%d\",\"name\":\"Posto\",\"url\":\"http://192.168.1.60:81/stream\",\"kind\":\"%s\"}", n++, kind);
    TEST_ASSERT_TRUE_MESSAGE(box.command("place.set", args) == Status::Ok, kind);
  }
  const char* field = nullptr;
  TEST_ASSERT_TRUE(box.command("place.set", "{\"id\":\"kx\",\"name\":\"Posto\",\"url\":\"http://a.example/\",\"kind\":\"srv\"}", &field) ==
                   Status::Invalid);
  TEST_ASSERT_EQUAL_STRING("kind", field);
  Doc doc(box.sys.kernel(), kTarget);
  TEST_ASSERT_EQUAL_INT(11, doc.v["places"].asInt());
  TEST_ASSERT_EQUAL_INT(5, doc.v["camSec"].asInt());
  // The proof of the channels is of the page: the device keeps how the owner wants it.
  TEST_ASSERT_TRUE(doc.v["tvLive"].asBool());
  TEST_ASSERT_EQUAL_INT(12, doc.v["tvLiveH"].asInt());
}

// Spotify: the board keeps the login and gives the page a pass, asked again when it ends. The
// login is never given back, and the one Spotify gives with a pass takes the place of the old.
void test_the_pass_of_spotify() {
  Box box;
  const char* kTokens = "https://accounts.spotify.com/api/token";
  std::string out;
  uint32_t ref = 0;
  Status outcome = Status::Pending;
  const auto pass = [&]() {
    ref = 0;
    outcome = Status::Pending;
    Json<4096> j;
    j.w.beginObject();
    CmdContext ctx;
    ctx.source = CmdSource::Local;
    ctx.result = &j.w;
    const Status s = box.sys.kernel().commands().execute(kTarget, "spot.token", JsonValue::parse("{}"), ctx);
    j.w.endObject();
    out = j.text();
    ref = ctx.ref;
    if (s == Status::Pending) {
      for (int i = 0; i < 20 && !box.sys.done(ref, outcome); ++i) box.sys.advance(250);
    }
    return s;
  };
  // No login: no pass. With a login and no Client ID: said.
  TEST_ASSERT_TRUE(pass() == Status::Denied);
  TEST_ASSERT_FALSE(Doc(box.sys.kernel(), kTarget).v["spotify"].asBool());
  TEST_ASSERT_TRUE(box.command("spot.set", "{\"token\":\"AQD-the-login-made-on-the-page-0001\"}") == Status::Ok);
  TEST_ASSERT_TRUE(Doc(box.sys.kernel(), kTarget).v["spotify"].asBool());
  TEST_ASSERT_TRUE(pass() == Status::Invalid);
  TEST_ASSERT_TRUE(box.command("config.set", "{\"spotifyId\":\"0123456789abcdef0123456789abcdef\"}") == Status::Ok);
  box.web().when(kTokens, 200, "{\"access_token\":\"BQC-pass-one\",\"token_type\":\"Bearer\",\"expires_in\":200,"
                               "\"refresh_token\":\"AQD-the-login-that-takes-its-place-0002\",\"scope\":\"user-read-playback-state\"}");
  TEST_ASSERT_TRUE(pass() == Status::Pending);
  TEST_ASSERT_TRUE(outcome == Status::Ok);
  const hal::native::HttpSeen asked = box.web().seen().back();
  TEST_ASSERT_EQUAL_STRING("POST", asked.method.c_str());
  TEST_ASSERT_EQUAL_STRING("application/x-www-form-urlencoded", asked.contentType.c_str());
  TEST_ASSERT_EQUAL_STRING("grant_type=refresh_token&refresh_token=AQD-the-login-made-on-the-page-0001"
                           "&client_id=0123456789abcdef0123456789abcdef", asked.body.c_str());
  // Asked again: the pass in hand, and nothing more to Spotify while it lasts.
  const size_t sent = box.web().count();
  TEST_ASSERT_TRUE(pass() == Status::Ok);
  TEST_ASSERT_TRUE(has(out, "\"token\":\"BQC-pass-one\""));
  TEST_ASSERT_TRUE(has(out, "\"sec\":200") || has(out, "\"sec\":19"));
  TEST_ASSERT_EQUAL_UINT(sent, box.web().count());
  // The login is not in the document, nor in the settings; the next pass is asked with the new one.
  Doc doc(box.sys.kernel(), kTarget);
  TEST_ASSERT_FALSE(has(doc.text(), "AQD-"));
  box.sys.advance(100000);
  box.web().when(kTokens, 200, "{\"access_token\":\"BQC-pass-two\",\"expires_in\":200}");
  TEST_ASSERT_TRUE(pass() == Status::Pending);
  TEST_ASSERT_TRUE(has(box.web().seen().back().body, "refresh_token=AQD-the-login-that-takes-its-place-0002&"));
  TEST_ASSERT_TRUE(pass() == Status::Ok);
  TEST_ASSERT_TRUE(has(out, "BQC-pass-two"));
  // Spotify does not know the login any more: it is forgotten, and the page is told.
  box.sys.advance(100000);
  box.web().when(kTokens, 400, "{\"error\":\"invalid_grant\"}");
  TEST_ASSERT_TRUE(pass() == Status::Pending);
  TEST_ASSERT_TRUE(outcome == Status::Denied);
  TEST_ASSERT_FALSE(Doc(box.sys.kernel(), kTarget).v["spotify"].asBool());
  TEST_ASSERT_TRUE(box.sys.logHas("spotify: the login is over"));
  TEST_ASSERT_TRUE(pass() == Status::Denied);
  // Forgotten by hand.
  TEST_ASSERT_TRUE(box.command("spot.set", "{\"token\":\"AQD-the-login-made-on-the-page-0003\"}") == Status::Ok);
  TEST_ASSERT_TRUE(box.command("spot.out", "{}") == Status::Ok);
  TEST_ASSERT_FALSE(Doc(box.sys.kernel(), kTarget).v["spotify"].asBool());
}

// Who reads the device without knowing the module (a server, a home system) finds what it
// keeps among its things, and what each of its commands is in the list of the commands.
void test_what_the_module_tells_who_does_not_know_it() {
  Box box;
  TEST_ASSERT_TRUE(box.command("fav.set", "{\"id\":\"r0001\",\"name\":\"One\",\"url\":\"https://radio.example/1\"}") ==
                   Status::Ok);
  TEST_ASSERT_TRUE(box.command("spot.set", "{\"token\":\"AQD-the-login-made-on-the-page-0004\"}") == Status::Ok);
  box.sys.advance(600);
  const std::string things = box.result("things", "{}");
  TEST_ASSERT_TRUE(has(things, "\"id\":\"favs\",\"kind\":\"number\""));
  TEST_ASSERT_TRUE(has(things, "\"id\":\"places\",\"kind\":\"number\""));
  TEST_ASSERT_TRUE(has(things, "\"id\":\"spotify\",\"kind\":\"flag\""));
  TEST_ASSERT_TRUE(has(things, "\"min\":0,\"max\":"));
  Doc doc(box.sys.kernel(), kTarget);
  TEST_ASSERT_TRUE(doc.v["favs"].asInt() >= 1);
  TEST_ASSERT_EQUAL_INT64(doc.v["favs"].asInt(), doc.v["things"]["values"]["favs"].asInt(-1));
  TEST_ASSERT_EQUAL_INT64(doc.v["places"].asInt(), doc.v["things"]["values"]["places"].asInt(-1));
  TEST_ASSERT_TRUE(doc.v["things"]["values"]["spotify"].asBool(false));
  // The login never travels with them.
  TEST_ASSERT_FALSE(has(doc.text(), "AQD-"));
  TEST_ASSERT_FALSE(has(things, "AQD-"));

  Json<16384> man;
  TEST_ASSERT_TRUE(box.sys.kernel().commands().manifest(kTarget, man.w) == Status::Ok);
  TEST_ASSERT_TRUE(man.w.complete());
  const JsonValue commands = man.parse()["commands"];
  int seen = 0;
  for (size_t i = 0; i < commands.size(); ++i) {
    const JsonValue c = commands.at(i);
    if (c["name"].stringEquals("spot.token")) {
      // The pass itself: to keep.
      TEST_ASSERT_TRUE(c["secret"].asBool(false));
      ++seen;
    } else if (c["name"].stringEquals("net.open") || c["name"].stringEquals("net.find")) {
      // Asks the network of the house, and addresses given from outside.
      TEST_ASSERT_TRUE(c["sensitive"].asBool(false));
      TEST_ASSERT_FALSE(c["readOnly"].valid());
      ++seen;
    } else if (c["name"].stringEquals("favs") || c["name"].stringEquals("places")) {
      TEST_ASSERT_TRUE(c["readOnly"].asBool(false));
      TEST_ASSERT_FALSE(c["ui"].valid());
      ++seen;
    } else if (c["name"].stringEquals("net.result") || c["name"].stringEquals("net.at")) {
      TEST_ASSERT_TRUE(c["ui"].asBool(false));
      ++seen;
    } else if (c["name"].stringEquals("fav.set") || c["name"].stringEquals("spot.set")) {
      // It changes something: it says nothing, as before.
      TEST_ASSERT_FALSE(c["readOnly"].valid());
      TEST_ASSERT_FALSE(c["sensitive"].valid());
      TEST_ASSERT_FALSE(c["secret"].valid());
      ++seen;
    }
  }
  TEST_ASSERT_EQUAL_INT(9, seen);
  TEST_ASSERT_TRUE(box.command("spot.out", "{}") == Status::Ok);
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_a_folder_of_a_media_server);
  RUN_TEST(test_a_list_of_television);
  RUN_TEST(test_cameras_pictures_and_films);
  RUN_TEST(test_television_and_cameras_through_the_module);
  RUN_TEST(test_the_pass_of_spotify);
  RUN_TEST(test_what_the_module_tells_who_does_not_know_it);
  RUN_TEST(test_a_page_that_fills);
  RUN_TEST(test_the_description_of_a_media_server);
  RUN_TEST(test_the_index_of_a_folder_on_the_web);
  RUN_TEST(test_the_episodes_of_a_podcast);
  RUN_TEST(test_playlists);
  RUN_TEST(test_what_an_answer_is);
  RUN_TEST(test_favourites_are_kept);
  RUN_TEST(test_the_list_in_pages_and_its_limit);
  RUN_TEST(test_the_favourites_of_the_free_radio_are_taken);
  RUN_TEST(test_the_places_of_the_player);
  RUN_TEST(test_the_media_servers_are_found);
  RUN_TEST(test_a_folder_is_read_from_the_media_server);
  RUN_TEST(test_addresses_are_read_for_what_they_are);
  return UNITY_END();
}

#else

void setUp() {}
void tearDown() {}

int main() {
  UNITY_BEGIN();
  return UNITY_END();
}

#endif
