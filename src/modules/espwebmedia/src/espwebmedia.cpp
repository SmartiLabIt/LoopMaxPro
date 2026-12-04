// LoopMaxPro - EspWebMedia: a web radio, with a player of what a network has to listen to and
// a television of what it has to watch. A free module; it took the place of EspRadio.
//   Radio:   the sound is of the browser that looks at the page, as in EspRadio; the device keeps
//            the favourite stations with their categories, the same from every phone and PC
//   Player:  the music of the media servers of the house (DLNA), the folders of a web server,
//            the episodes of a podcast, a playlist. A page cannot ask these to the devices of a
//            network, the board can: it finds the media servers, reads a folder a page at a time
//            and gives the page the addresses, which the browser then plays by itself
//   Places:  the addresses the owner keeps: a podcast, a folder, a playlist, a stream, a list
//            of television, a camera
//   TV:      shown by the browser as the sound is played by it; the board reads the lists of
//            channels, the folders and the media servers, and tells what an address is
//   Spotify: the page is a remote control of the Spotify of the owner; the board keeps the login
//            and gives the page a pass that lasts an hour, asked to Spotify when the old one ends
// Nothing is asked to the network on its own: a search and a reading start from a command of the
// page. Only questions that read: a search of the media servers, a GET, the Browse of a media
// server. How an answer is read is net.h; the interface is ui/espwebmedia.js.
#include "lmp_config.h"

// The sources of every module are compiled in every build: this one needs the questions to the
// network and the client of web services, which the light edition has not.
#if LMP_FEATURE_PROBE && LMP_FEATURE_HTTPCLIENT

#include <stdio.h>
#include <string.h>

#include "hal/api/memory.h"
#include "kernel/kernel.h"
#include "net.h"
#include "sdk/module.h"
#include "sdk/state.h"
#include "services/httpclient/httpclient_service.h"
#include "services/probe/probe_service.h"
#include "services/storage/storage_service.h"

namespace espwebmedia {

using lmp::Status;

struct Cfg {
  lmp::FixedString<160> cats;    // the categories of the favourites in their order, a comma between
  lmp::FixedString<3> country;   // the country the search starts from; empty: the page chooses
  uint8_t scanSec;               // seconds on each station while scanning
  uint8_t camSec;                // seconds between two pictures of a camera that gives pictures
  bool tvLive;                   // the page proves by itself the channels of the group in sight
  uint8_t tvLiveH;               // hours the proof of a channel is good for
  lmp::FixedString<48> spotifyId;      // the Client ID of the app the owner made at Spotify
  lmp::FixedString<100> spotifyBack;   // the https page the login to Spotify goes through
};

}  // namespace espwebmedia

LMP_FIELDS(espwebmedia::Cfg,
  LMP_F(cats,    "cats",    Str(0, 159, "").technical()),
  LMP_F(country, "country", Str(0, 2, "")),
  LMP_F(scanSec, "scanSec", U8(3, 60, 8).unit("s")),
  LMP_F(camSec,  "camSec",  U8(1, 60, 5).unit("s")),
  LMP_F(tvLive,  "tvLive",  Bool(true)),
  LMP_F(tvLiveH, "tvLiveH", U8(1, 72, 12).unit("h")),
  LMP_F(spotifyId,   "spotifyId",   Str(0, 47, "").technical()),
  LMP_F(spotifyBack, "spotifyBack", Str(0, 99, "https://smartilab.it/espwebmedia/spotify.html").technical()))

namespace espwebmedia {

constexpr const char* kFavFile = "/espwebmedia/favs.jsonl";
constexpr const char* kPlaceFile = "/espwebmedia/places.jsonl";
// The favourites of the free radio, when this board had it: taken once, at the first start.
constexpr const char* kFreeFile = "/espradio/favs.jsonl";
// A favourite on file is a line of JSON, with short names:
//   {"i":id,"n":name,"u":address,"c":category,"l":logo,"t":info}
// and so is a place: {"i":id,"n":name,"u":address,"k":kind}
constexpr size_t kLineMax = 480;
constexpr size_t kPlaceLine = 320;
constexpr size_t kPage = 2800;   // the characters of a page of a list
// How many the board keeps. A file is in memory while a command reads or changes it, and only
// then: as much as it holds, not as much as it may.
#if LMP_MODULE_MEM >= 3
constexpr uint16_t kFavMax = 300, kPlaceMax = 100;
constexpr uint8_t kServers = 12;
#elif LMP_MODULE_MEM == 2
constexpr uint16_t kFavMax = 120, kPlaceMax = 60;
constexpr uint8_t kServers = 8;
#else
constexpr uint16_t kFavMax = 40, kPlaceMax = 24;
constexpr uint8_t kServers = 5;
#endif
constexpr size_t kFavCap = static_cast<size_t>(kFavMax) * 320 + 1;
constexpr size_t kPlaceCap = static_cast<size_t>(kPlaceMax) * kPlaceLine + 1;

// The memory of a reading, taken at the first one and given back two minutes after the last:
// the window an answer is read through, the page of entries, the question to a media server,
// where the media servers found say their description is.
constexpr size_t kWindow = LMP_MODULE_MEM >= 2 ? 4096 : 3072;
// A page goes back in one answer of a command, with a few members around it.
constexpr size_t kPageCap = LMP_HTTP_RESP_MAX - 800 < 12000 ? LMP_HTTP_RESP_MAX - 800 : 12000;
constexpr size_t kBodyCap = 1152;
constexpr size_t kLocCap = 128;
constexpr size_t kMemory = kWindow + kPageCap + kBodyCap + static_cast<size_t>(kServers) * kLocCap;
constexpr uint16_t kAsk = 32;            // the entries asked to a media server at a time
// Spotify: where its passes are asked, where the login is kept, and the memory of one question:
// the pass first, then the question and its answer.
constexpr const char* kSpotUrl = "https://accounts.spotify.com/api/token";
constexpr const char* kSpotFile = "/espwebmedia/spot.txt";
constexpr size_t kPassCap = 1024, kAskCap = 640, kSpotCap = kPassCap + kAskCap + 1536;
constexpr uint32_t kKeepMs = 120000;
constexpr uint32_t kSearchMs = 3000;

// A command carries at most LMP_CMD_TEXT characters of text: a new favourite arrives in two
// commands, name and address first, then logo and info.
const lmp::ArgSpec kSetArgs[] = {
    lmp::Arg::str("id", 2, 23),
    lmp::Arg::str("name", 1, 43).optional(),
    lmp::Arg::str("url", 8, 159).optional(),
    lmp::Arg::str("cat", 0, 19).optional(),
    lmp::Arg::str("logo", 0, 119).optional(),
    lmp::Arg::str("info", 0, 59).optional(),
};
const lmp::ArgSpec kIdArgs[] = {lmp::Arg::str("id", 2, 23)};
const lmp::ArgSpec kFromArgs[] = {lmp::Arg::u16("from", 0, 999).optional()};
const lmp::ArgSpec kRenameArgs[] = {lmp::Arg::str("from", 1, 19), lmp::Arg::str("to", 0, 19)};
const lmp::ArgSpec kPlaceArgs[] = {
    lmp::Arg::str("id", 2, 23),
    lmp::Arg::str("name", 1, 43),
    lmp::Arg::str("url", 8, 179),
    lmp::Arg::str("kind", 0, 5).optional(),
};
// The address and the folder of a media server may not fit one command together: then the
// address comes first, with net.at, and net.open follows without it.
const lmp::ArgSpec kAtArgs[] = {lmp::Arg::str("url", 8, 199)};
const lmp::ArgSpec kSpotArgs[] = {lmp::Arg::secret("token", 20, 240)};
const lmp::ArgSpec kOpenArgs[] = {
    lmp::Arg::str("url", 8, 199).optional(),
    lmp::Arg::str("kind", 0, 5).optional(),
    lmp::Arg::str("id", 0, 199).optional(),
    lmp::Arg::u32("from", 0, 100000).optional(),
};

struct Fav {
  char id[24] = "", name[44] = "", url[160] = "", cat[20] = "", logo[120] = "", info[60] = "";
};

void copyText(char* out, size_t cap, const char* text) { snprintf(out, cap, "%s", text ? text : ""); }

bool isWeb(const char* url) { return strncmp(url, "http://", 7) == 0 || strncmp(url, "https://", 8) == 0; }

// What a place is: told by who adds it, or found by the first reading. Empty: not known yet.
// audio, video: played as they are; sc: a page of SoundCloud; mjpeg, photo: a camera; page: a
// page shown inside this one; the others are read by the board.
bool goodKind(const char* kind) {
  static const char* const kKinds[] = {"", "audio", "video", "dlna", "web", "feed", "list", "iptv", "sc", "mjpeg", "photo", "page"};
  for (const char* k : kKinds) {
    if (strcmp(kind, k) == 0) return true;
  }
  return false;
}

// Letters, digits and . _ : - only: an id is looked for on file as it is written.
bool goodId(const char* id) {
  for (const char* p = id; *p; ++p) {
    const char c = *p;
    const bool good = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||
                      c == '.' || c == '_' || c == ':' || c == '-';
    if (!good) return false;
  }
  return id[0] != '\0';
}

// A favourite as its line on file, with the end of line. 0 when it does not fit.
size_t lineOf(const Fav& f, char* out, size_t cap) {
  lmp::BufferSink sink(out, cap - 1);
  lmp::JsonWriter w(sink);
  w.beginObject();
  w.str("i", f.id);
  w.str("n", f.name);
  w.str("u", f.url);
  if (f.cat[0]) w.str("c", f.cat);
  if (f.logo[0]) w.str("l", f.logo);
  if (f.info[0]) w.str("t", f.info);
  w.endObject();
  if (!w.complete()) return 0;
  size_t n = sink.view().size;
  out[n++] = '\n';
  return n;
}

void favOf(const char* line, size_t size, Fav& f) {
  const lmp::JsonValue v = lmp::JsonValue::parse(lmp::StringView(line, size));
  v["i"].getString(f.id, sizeof(f.id));
  v["n"].getString(f.name, sizeof(f.name));
  v["u"].getString(f.url, sizeof(f.url));
  v["c"].getString(f.cat, sizeof(f.cat));
  v["l"].getString(f.logo, sizeof(f.logo));
  v["t"].getString(f.info, sizeof(f.info));
}

// A file of lines in memory, for the time of one command.
struct Book {
  char* text = nullptr;
  size_t len = 0, cap = 0;

  ~Book() {
    if (text) lmp::hal::freeLarge(text);
  }

  // most: the largest the file may be. room: what it is known to hold and what one command can
  // add; a file found larger than that is read again with all the room.
  Status open(lmp::IStorage* storage, const char* path, size_t most, size_t room) {
    if (!storage) return Status::Unsupported;
    Status s = Status::NoMem;
    for (cap = room < most ? room : most;; cap = most) {
      text = static_cast<char*>(lmp::hal::allocLarge(cap));
      if (!text) return Status::NoMem;
      len = 0;
      if (!storage->exists(path)) return Status::Ok;
      s = storage->readFile(path, text, cap, len);
      if (s != Status::NoMem || cap >= most) break;
      lmp::hal::freeLarge(text);
      text = nullptr;
    }
    if (s != Status::Ok) len = 0;
    return s;
  }

  // The size of the line at p, with its end of line.
  size_t lineAt(size_t p) const {
    const void* end = memchr(text + p, '\n', len - p);
    return end ? static_cast<size_t>(static_cast<const char*>(end) - (text + p)) + 1 : len - p;
  }

  uint16_t count() const {
    uint16_t n = 0;
    for (size_t p = 0; p < len; p += lineAt(p)) ++n;
    return n;
  }

  // Where the line with this id is, and how long it is. False when it is not there.
  bool find(const char* id, size_t& at, size_t& size) const {
    char head[40];
    const size_t n = static_cast<size_t>(snprintf(head, sizeof(head), "{\"i\":\"%s\"", id));
    for (size_t p = 0; p < len;) {
      const size_t line = lineAt(p);
      if (line > n && memcmp(text + p, head, n) == 0) {
        at = p;
        size = line;
        return true;
      }
      p += line;
    }
    return false;
  }

  // Puts a line in the place of size characters at at: a new one at the end with size 0, none
  // in the place of one with lineLen 0. False when the file would not fit.
  bool put(size_t at, size_t size, const char* line, size_t lineLen) {
    if (len - size + lineLen >= cap) return false;
    memmove(text + at + lineLen, text + at + size, len - at - size);
    if (lineLen) memcpy(text + at, line, lineLen);
    len = len - size + lineLen;
    return true;
  }
};

class EspWebMedia;

// The settings: the page shows them from the document, which is told when they change.
class Settings final : public lmp::sdk::ModuleConfig<Cfg> {
 public:
  EspWebMedia* owner = nullptr;

 protected:
  void applied() override;
};

class EspWebMedia final : public lmp::sdk::Module {
  LMP_MODULE("espwebmedia", "EspWebMedia", "\xF0\x9F\x8E\xA7", "1.1.1", lmp::sdk::ModuleKind::Online, 1000)

 public:
  Status onInit(lmp::sdk::ModuleContext& c) override {
    kernel_ = c.kernel;
    cfg_.owner = this;
    LMP_TRY(useSettings(cfg_));
    c.commands->add("favs", LMP_HELP("The favourite stations, a page at a time"), kFromArgs,
                    [this](const lmp::Args& a, lmp::CmdContext& ctx) -> Status {
                      return list(kFavFile, kFavCap, favBytes_, "favs", kFavMax, a.u16("from"), ctx);
                    },
                    lmp::kCmdReadOnly);
    c.commands->add("fav.set", LMP_HELP("A favourite station, new or changed: name, address, category, logo, info"),
                    kSetArgs,
                    [this](const lmp::Args& a, lmp::CmdContext& ctx) -> Status { return set(a, ctx); });
    c.commands->add("fav.remove", LMP_HELP("Forgets a favourite station"), kIdArgs,
                    [this](const lmp::Args& a, lmp::CmdContext&) -> Status {
                      return remove(kFavFile, kFavCap, favBytes_, a.str("id"));
                    });
    c.commands->add("cat.rename", LMP_HELP("Gives the favourites of a category another one, or none"),
                    kRenameArgs,
                    [this](const lmp::Args& a, lmp::CmdContext&) -> Status {
                      return rename(a.str("from"), a.str("to"));
                    });
    c.commands->add("places", LMP_HELP("The addresses kept for the player, a page at a time"), kFromArgs,
                    [this](const lmp::Args& a, lmp::CmdContext& ctx) -> Status {
                      return list(kPlaceFile, kPlaceCap, placeBytes_, "places", kPlaceMax, a.u16("from"), ctx);
                    },
                    lmp::kCmdReadOnly);
    c.commands->add("place.set", LMP_HELP("An address for the player, new or changed: a podcast, a folder, a playlist"),
                    kPlaceArgs,
                    [this](const lmp::Args& a, lmp::CmdContext& ctx) -> Status { return setPlace(a, ctx); });
    c.commands->add("place.remove", LMP_HELP("Forgets an address of the player"), kIdArgs,
                    [this](const lmp::Args& a, lmp::CmdContext&) -> Status {
                      return remove(kPlaceFile, kPlaceCap, placeBytes_, a.str("id"));
                    });
    // The search and the readings ask other devices of the network of the house, and
    // addresses given from outside: not to be offered lightly.
    c.commands->add("net.find", LMP_HELP("Looks for the media servers of the network"),
                    [this](const lmp::Args&, lmp::CmdContext& ctx) -> Status { return find(ctx.ref); },
                    lmp::kCmdAsync | lmp::kCmdSensitive);
    c.commands->add("net.at", LMP_HELP("The address net.open asks when it is given none"), kAtArgs,
                    [this](const lmp::Args& a, lmp::CmdContext&) -> Status {
                      copyText(at_, sizeof(at_), a.str("url"));
                      return Status::Ok;
                    },
                    lmp::kCmdUi);
    c.commands->add("net.open", LMP_HELP("Reads a folder of a media server, a folder on the web, a podcast, a playlist"),
                    kOpenArgs,
                    [this](const lmp::Args& a, lmp::CmdContext& ctx) -> Status { return open(a, ctx); },
                    lmp::kCmdAsync | lmp::kCmdSensitive);
    c.commands->add("net.result", LMP_HELP("What the last search or reading found"),
                    [this](const lmp::Args&, lmp::CmdContext& ctx) -> Status { return result(ctx); },
                    lmp::kCmdReadOnly | lmp::kCmdUi);
    c.commands->add("spot.set", LMP_HELP("Keeps the login to Spotify made on its page"), kSpotArgs,
                    [this](const lmp::Args& a, lmp::CmdContext&) -> Status { return spotKeep(a.str("token")); });
    c.commands->add("spot.out", LMP_HELP("Forgets the login to Spotify"),
                    [this](const lmp::Args&, lmp::CmdContext&) -> Status { return spotKeep(nullptr); }, lmp::kCmdSensitive);
    // Its answer is the pass itself: who carries it must not show it, nor write it down.
    c.commands->add("spot.token", LMP_HELP("A pass for Spotify, good for some minutes at least"),
                    [this](const lmp::Args&, lmp::CmdContext& ctx) -> Status { return spotPass(ctx); },
                    lmp::kCmdAsync | lmp::kCmdSecret);
    // A reading that was travelling when the module stopped still has the memory.
    if (!asking_) job_ = Job();
    at_[0] = '\0';
    lmp::IStorage* storage = c.storage;
    spotIn_ = storage && storage->exists(kSpotFile);
    if (storage && !storage->exists(kFavFile) && storage->exists(kFreeFile)) {
      Book old;
      if (old.open(storage, kFreeFile, kFavCap, kFavCap) == Status::Ok && old.len &&
          storage->writeFile(kFavFile, lmp::StringView(old.text, old.len)) == Status::Ok) {
        LMP_LOGI(c.log, "favourites of EspRadio taken: %u", static_cast<unsigned>(old.count()));
      }
    }
    counted(kFavFile, kFavCap, favBytes_, favs_);
    counted(kPlaceFile, kPlaceCap, placeBytes_, places_);
    return Status::Ok;
  }

  void onTick(uint32_t nowMs) override {
    nowMs_ = nowMs;
    // Nobody read for a while: the memory of the readings goes back.
    if (mem_ && !asking_ && nowMs - job_.usedMs > kKeepMs) {
      freeMemory();
      job_.phase = Phase::Idle;
    }
  }

  void onStop() override {
    if (job_.ref && kernel_) kernel_->events().publish(lmp::commandDone(job_.ref, Status::Io));
    job_.ref = 0;
    // An answer still travelling is read through this memory: it stays until it is over.
    if (!asking_) freeMemory();
    if (spotRef_ && kernel_) kernel_->events().publish(lmp::commandDone(spotRef_, Status::Io));
    spotRef_ = 0;
    if (spot_ && !spotAsking_) {
      lmp::hal::freeLarge(spot_);
      spot_ = nullptr;
    }
  }

  void describe(lmp::JsonWriter& w) const override {
    w.u32("favs", favs_);
    w.u32("max", kFavMax);
    w.str("cats", cfg_->cats.c_str());
    w.str("country", cfg_->country.c_str());
    w.u32("scanSec", cfg_->scanSec);
    w.u32("places", places_);
    w.u32("placesMax", kPlaceMax);
    w.u32("camSec", cfg_->camSec);
    w.boolean("tvLive", cfg_->tvLive);
    w.u32("tvLiveH", cfg_->tvLiveH);
    w.str("spotifyId", cfg_->spotifyId.c_str());
    w.str("spotifyBack", cfg_->spotifyBack.c_str());
    w.boolean("spotify", spotIn_);
  }

  void onSettings() { markChanged(); }

  // What a home system reads of the module (sdk/home.h): how much it keeps, and whether it can
  // command Spotify. The sound is of the browser that looks at the page: here there is
  // nothing to turn on or off.
  void things(lmp::sdk::ThingSink& out) const override {
    out.range(0, kFavMax);
    out.number("favs", {"Favourite stations", "Stazioni preferite"}, favs_);
    out.range(0, kPlaceMax);
    out.number("places", {"Kept addresses", "Indirizzi tenuti"}, places_);
    out.flag("spotify", {"Spotify login", "Accesso a Spotify"}, spotIn_);
  }

 private:
  enum class Phase : uint8_t { Idle, Busy, Done, Failed };
  enum class What : uint8_t { None, Find, Open };

  struct Job {
    Phase phase = Phase::Idle;
    What what = What::None;
    uint16_t seq = 0;
    uint32_t ref = 0;        // the command that waits for the end
    Status error = Status::Ok;
    int http = 0;
    net::Kind kind = net::Kind::Auto;
    uint32_t from = 0;
    uint32_t usedMs = 0;
    uint8_t found = 0, at = 0;       // the media servers that answered, and the one being read
    uint16_t cut = 0;                // the ones whose address arrived cut, a bit each
    lmp::hal::Ip4 ip[kServers];
    char url[204] = "";
    char id[200] = "";
  };

  // ---------------------------------------------------------------- the files

  void counted(const char* path, size_t most, size_t& bytes, uint16_t& count) {
    Book book;
    const bool good = book.open(ctx().storage, path, most, most) == Status::Ok;
    bytes = good ? book.len : 0;
    count = good ? book.count() : 0;
  }

  // What a file is known to hold, and what one command can add: a line, a category longer in
  // every line.
  static size_t roomFor(size_t bytes) { return bytes + kLineMax + static_cast<size_t>(kFavMax) * 20 + 1; }

  Status list(const char* path, size_t most, size_t bytes, const char* key, uint16_t max, uint16_t from,
              lmp::CmdContext& ctx) {
    if (!ctx.result) return Status::Ok;
    Book book;
    LMP_TRY(book.open(this->ctx().storage, path, most, roomFor(bytes)));
    lmp::JsonWriter& w = *ctx.result;
    w.u32("count", book.count());
    w.u32("max", max);
    w.beginArray(key);
    uint16_t i = 0;
    size_t used = 0;
    size_t p = 0;
    for (; p < book.len; ++i) {
      const size_t line = book.lineAt(p);
      if (i >= from) {
        if (used && used + line > kPage) break;
        // A line is JSON as it is, less its end of line.
        w.raw(lmp::StringView(book.text + p, book.text[p + line - 1] == '\n' ? line - 1 : line));
        used += line;
      }
      p += line;
    }
    w.endArray();
    if (p < book.len) w.u32("next", i);
    return Status::Ok;
  }

  Status set(const lmp::Args& a, lmp::CmdContext& ctx) {
    const char* id = a.str("id");
    if (!goodId(id)) {
      ctx.errorField = "id";
      return Status::Invalid;
    }
    Book book;
    LMP_TRY(book.open(this->ctx().storage, kFavFile, kFavCap, roomFor(favBytes_)));
    Fav f;
    size_t at = book.len, size = 0;
    const bool known = book.find(id, at, size);
    if (known) {
      favOf(book.text + at, size, f);
    } else {
      // A new one: with its name and its address, and room for it.
      if (!a.has("name") || !a.has("url")) {
        ctx.errorField = a.has("name") ? "url" : "name";
        return Status::Invalid;
      }
      if (book.count() >= kFavMax) return Status::NoMem;
      copyText(f.id, sizeof(f.id), id);
    }
    if (a.has("name")) copyText(f.name, sizeof(f.name), a.str("name"));
    if (a.has("url")) copyText(f.url, sizeof(f.url), a.str("url"));
    if (a.has("cat")) copyText(f.cat, sizeof(f.cat), a.str("cat"));
    if (a.has("logo")) copyText(f.logo, sizeof(f.logo), a.str("logo"));
    if (a.has("info")) copyText(f.info, sizeof(f.info), a.str("info"));
    if (!isWeb(f.url)) {
      ctx.errorField = "url";
      return Status::Invalid;
    }
    char line[kLineMax];
    const size_t n = lineOf(f, line, sizeof(line));
    if (!n) return Status::Invalid;
    if (!book.put(at, size, line, n)) return Status::NoMem;
    return write(kFavFile, book);
  }

  Status setPlace(const lmp::Args& a, lmp::CmdContext& ctx) {
    const char* id = a.str("id");
    const char* kind = a.str("kind", "");
    if (!goodId(id) || !isWeb(a.str("url"))) {
      ctx.errorField = goodId(id) ? "url" : "id";
      return Status::Invalid;
    }
    if (!goodKind(kind)) {
      ctx.errorField = "kind";
      return Status::Invalid;
    }
    Book book;
    LMP_TRY(book.open(this->ctx().storage, kPlaceFile, kPlaceCap, placeBytes_ + kPlaceLine + 1));
    size_t at = book.len, size = 0;
    if (!book.find(id, at, size) && book.count() >= kPlaceMax) return Status::NoMem;
    char line[kPlaceLine];
    lmp::BufferSink sink(line, sizeof(line) - 1);
    lmp::JsonWriter w(sink);
    w.beginObject();
    w.str("i", id);
    w.str("n", a.str("name"));
    w.str("u", a.str("url"));
    if (kind[0]) w.str("k", kind);
    w.endObject();
    if (!w.complete()) return Status::Invalid;
    size_t n = sink.view().size;
    line[n++] = '\n';
    if (!book.put(at, size, line, n)) return Status::NoMem;
    return write(kPlaceFile, book);
  }

  Status remove(const char* path, size_t most, size_t bytes, const char* id) {
    Book book;
    LMP_TRY(book.open(ctx().storage, path, most, roomFor(bytes)));
    size_t at = 0, size = 0;
    if (!book.find(id, at, size)) return Status::NotFound;
    book.put(at, size, nullptr, 0);
    return write(path, book);
  }

  Status rename(const char* from, const char* to) {
    Book book;
    LMP_TRY(book.open(ctx().storage, kFavFile, kFavCap, roomFor(favBytes_)));
    bool changed = false;
    char line[kLineMax];
    for (size_t p = 0; p < book.len;) {
      size_t size = book.lineAt(p);
      Fav f;
      favOf(book.text + p, size, f);
      if (strcmp(f.cat, from) == 0) {
        copyText(f.cat, sizeof(f.cat), to);
        const size_t n = lineOf(f, line, sizeof(line));
        if (!n || !book.put(p, size, line, n)) return Status::NoMem;
        size = n;
        changed = true;
      }
      p += size;
    }
    return changed ? write(kFavFile, book) : Status::Ok;
  }

  Status write(const char* path, const Book& book) {
    const bool favs = strcmp(path, kFavFile) == 0;
    const Status s = ctx().storage->writeFile(path, lmp::StringView(book.text, book.len));
    if (s != Status::Ok) {
      LMP_LOGE(ctx().log, "%s not written: %s", favs ? "favourites" : "places", lmp::statusName(s));
      return s;
    }
    (favs ? favBytes_ : placeBytes_) = book.len;
    (favs ? favs_ : places_) = book.count();
    markChanged();
    return Status::Ok;
  }

  // ---------------------------------------------------------------- the readings

  char* window() const { return mem_; }
  char* pageRoom() const { return mem_ + kWindow; }
  char* body() const { return mem_ + kWindow + kPageCap; }
  char* location(uint8_t i) const { return mem_ + kWindow + kPageCap + kBodyCap + static_cast<size_t>(i) * kLocCap; }

  Status takeMemory() {
    if (!mem_) mem_ = static_cast<char*>(lmp::hal::allocLarge(kMemory));
    return mem_ ? Status::Ok : Status::NoMem;
  }

  void freeMemory() {
    if (mem_) lmp::hal::freeLarge(mem_);
    mem_ = nullptr;
  }

  // A reading starts: what the one before found is no more.
  Status begin(What what, net::Kind kind, uint32_t ref) {
    LMP_TRY(takeMemory());
    const uint16_t seq = static_cast<uint16_t>(job_.seq + 1);
    job_ = Job();
    job_.seq = seq;
    job_.what = what;
    job_.kind = kind;
    job_.ref = ref;
    job_.phase = Phase::Busy;
    job_.usedMs = nowMs_;
    stopped_ = false;
    return Status::Ok;
  }

  // The command could not even leave: nothing to wait for.
  Status refused(Status why) {
    job_.phase = Phase::Idle;
    job_.what = What::None;
    job_.ref = 0;
    asking_ = false;
    return why;
  }

  void finish(Status outcome) {
    job_.phase = outcome == Status::Ok ? Phase::Done : Phase::Failed;
    job_.error = outcome;
    job_.usedMs = nowMs_;
    if (job_.ref && kernel_) kernel_->events().publish(lmp::commandDone(job_.ref, outcome));
    job_.ref = 0;
  }

  // In the context of the request: the answer, piece by piece.
  bool piece(lmp::Span<const uint8_t> data) {
    if (!reader_.feed(data.data(), data.size())) stopped_ = true;
    return !stopped_;
  }

  // ---- the media servers of the network: who says to be one, then the description of each.
  Status find(uint32_t ref) {
    if (asking_) return Status::Busy;
    lmp::IProbeService* asker = ctx().probe;
    lmp::IHttpClientService* http = ctx().http;
    if (!asker || !asker->ready() || !http || !http->ready()) return Status::Denied;
    LMP_TRY(begin(What::Find, net::Kind::Server, ref));
    page_.begin(pageRoom(), kPageCap, 0);
    lmp::ProbeAsk what;
    what.kind = lmp::ProbeKind::Ssdp;
    what.service = net::kMediaServer;
    what.timeoutMs = kSearchMs;
    asking_ = true;
    const uint16_t seq = job_.seq;
    const Status s = asker->ask(what, [this, seq](const lmp::ProbeAnswer& a) { answered(a, seq); });
    if (s != Status::Ok) return refused(s);
    return ref ? Status::Pending : Status::Ok;
  }

  void answered(const lmp::ProbeAnswer& a, uint16_t seq) {
    asking_ = false;
    if (seq != job_.seq || job_.phase != Phase::Busy) return;
    for (const lmp::hal::SsdpHit& hit : a.devices) {
      if (job_.found >= kServers) break;
      if (!isWeb(hit.location)) continue;
      // A server answers more than once: with each of its names, from each of its addresses.
      bool known = false;
      for (uint8_t i = 0; i < job_.found; ++i) known = known || strcmp(location(i), hit.location) == 0;
      if (known) continue;
      copyText(location(job_.found), kLocCap, hit.location);
      job_.ip[job_.found] = hit.ip;
      // An address that fills its room arrived cut: the server is asked again, alone.
      if (strlen(hit.location) + 1 >= sizeof(hit.location)) job_.cut = static_cast<uint16_t>(job_.cut | (1u << job_.found));
      ++job_.found;
    }
    job_.at = 0;
    describeNext();
  }

  void describeNext() {
    if (job_.at >= job_.found) {
      LMP_LOGI(ctx().log, "media servers in the network: %u", static_cast<unsigned>(page_.count));
      return finish(Status::Ok);
    }
    const uint16_t seq = job_.seq;
    if (job_.cut & (1u << job_.at)) {
      // The whole address: a search sent to that server alone, the answer read here.
      lmp::IProbeService* asker = ctx().probe;
      char host[16];
      job_.ip[job_.at].toString(host, sizeof(host));
      const int len = snprintf(body(), kBodyCap,
                               "M-SEARCH * HTTP/1.1\r\nHOST: %s:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 1\r\nST: %s\r\n\r\n",
                               host, net::kMediaServer);
      lmp::ProbeAsk what;
      what.kind = lmp::ProbeKind::Udp;
      what.ip = job_.ip[job_.at];
      what.port = 1900;
      what.anyPort = true;   // a device answers from a port of its own
      what.data = reinterpret_cast<const uint8_t*>(body());
      what.len = static_cast<size_t>(len);
      what.reply = reinterpret_cast<uint8_t*>(window());
      what.cap = kWindow - 1;
      what.timeoutMs = 2000;
      asking_ = true;
      if (!asker || asker->ask(what, [this, seq](const lmp::ProbeAnswer& a) { located(a, seq); }) != Status::Ok) {
        asking_ = false;
        ++job_.at;
        describeNext();
      }
      return;
    }
    lmp::IHttpClientService* http = ctx().http;
    reader_.begin(net::Kind::Server, location(job_.at), &page_, window(), kWindow);
    lmp::HttpFetch what;
    what.url = location(job_.at);
    what.sink = [this](lmp::Span<const uint8_t> data) { return piece(data); };
    what.timeoutMs = 4000;
    what.quiet = true;
    stopped_ = false;
    asking_ = true;
    if (!http || http->fetch(what, [this, seq](const lmp::HttpAnswer&) { described(seq); }) != Status::Ok) {
      asking_ = false;
      ++job_.at;
      describeNext();
    }
  }

  void located(const lmp::ProbeAnswer& a, uint16_t seq) {
    asking_ = false;
    if (seq != job_.seq || job_.phase != Phase::Busy) return;
    job_.cut = static_cast<uint16_t>(job_.cut & ~(1u << job_.at));
    char* reply = window();
    reply[a.result == Status::Ok && a.got < kWindow ? a.got : 0] = '\0';
    char whole[kLocCap];
    if (net::headerOf(reply, "LOCATION", whole, sizeof(whole)) && isWeb(whole)) copyText(location(job_.at), kLocCap, whole);
    else ++job_.at;   // no answer: this one is left out
    describeNext();
  }

  void described(uint16_t seq) {
    asking_ = false;
    if (seq != job_.seq || job_.phase != Phase::Busy) return;
    // A server found is an entry of the page: its name, and where its folders are asked.
    reader_.end();
    ++job_.at;
    describeNext();
  }

  // ---- a folder of a media server, a folder on the web, a podcast, a playlist.
  Status open(const lmp::Args& a, lmp::CmdContext& ctx) {
    if (asking_) return Status::Busy;
    lmp::IHttpClientService* http = this->ctx().http;
    if (!http || !http->ready()) return Status::Denied;
    const char* url = a.has("url") ? a.str("url") : at_;
    if (!isWeb(url)) {
      ctx.errorField = "url";
      return Status::Invalid;
    }
    if (strncmp(url, "https://", 8) == 0 && !http->secure()) {
      ctx.errorField = "url";
      return Status::Unsupported;
    }
    const net::Kind kind = net::kindFrom(a.str("kind", ""));
    // The texts of the command are copied before the job is made new: at_ too is one of them.
    char asked[200], id[200];
    copyText(asked, sizeof(asked), url);
    copyText(id, sizeof(id), a.str("id", ""));
    const uint32_t from = a.u32("from");
    LMP_TRY(begin(What::Open, kind, ctx.ref));
    // A site asked without a path is asked its first page.
    snprintf(job_.url, sizeof(job_.url), "%s%s", asked, strpbrk(strstr(asked, "://") + 3, "/?#") ? "" : "/");
    const bool dlna = kind == net::Kind::Dlna;
    // Of a media server: the folder, and "0" is the first one. Of a list of television: what is
    // wanted of it.
    copyText(job_.id, sizeof(job_.id), dlna && !id[0] ? "0" : id);
    job_.from = from;
    // A media server gives the page asked; of any other answer the entries before it are passed over.
    page_.begin(pageRoom(), kPageCap, dlna ? 0 : static_cast<uint16_t>(from > 65000 ? 65000 : from));
    reader_.begin(kind, job_.url, &page_, window(), kWindow);
    // The groups of a list of television are counted where a media server is asked its folders.
    if (!dlna) reader_.filter(job_.id, body(), kBodyCap + static_cast<size_t>(kServers) * kLocCap);
    lmp::HttpFetch what;
    what.url = job_.url;
    what.sink = [this](lmp::Span<const uint8_t> data) { return piece(data); };
    what.headerSink = [this](const char* name, const char* value) { reader_.header(name, value); };
    what.timeoutMs = dlna ? 8000 : 20000;
    what.quiet = true;
    if (dlna) {
      const int len = net::browseBody(body(), kBodyCap, job_.id, from, kAsk);
      if (len <= 0 || static_cast<size_t>(len) >= kBodyCap) {
        ctx.errorField = "id";
        return refused(Status::Invalid);
      }
      what.method = lmp::hal::HttpMethod::Post;
      what.contentType = "text/xml; charset=\"utf-8\"";
      what.body = lmp::StringView(body(), static_cast<size_t>(len));
      soap_[0].name = "SOAPAction";
      soap_[0].value = net::kBrowseAction;
      what.headers = lmp::Span<const lmp::hal::HttpHeader>(soap_, 1);
    }
    asking_ = true;
    const uint16_t seq = job_.seq;
    const Status s = http->fetch(what, [this, seq](const lmp::HttpAnswer& answer) { opened(answer, seq); });
    if (s != Status::Ok) return refused(s);
    return ctx.ref ? Status::Pending : Status::Ok;
  }

  void opened(const lmp::HttpAnswer& a, uint16_t seq) {
    asking_ = false;
    if (seq != job_.seq || job_.phase != Phase::Busy) return;
    reader_.end();
    job_.kind = reader_.kind();
    job_.http = a.status;
    // What a server says with an error is not what was asked: the page that comes with it is
    // not read as a list or a folder. Nor is a page given where a list was asked.
    if (a.status == 404 || reader_.markup()) return finish(Status::NotFound);
    if (a.status == 401 || a.status == 403) return finish(Status::Denied);
    if (a.status && (a.status < 200 || a.status >= 300)) return finish(Status::Io);
    // Stopped by the reader when it had enough: what counts is what was read.
    if (page_.count || stopped_ || (job_.kind >= net::Kind::Audio && job_.kind <= net::Kind::Photo)) return finish(Status::Ok);
    if (a.result != Status::Ok) return finish(a.result);
    if (!a.status) return finish(Status::Io);
    finish(Status::Ok);   // an empty folder, or nothing to listen to in what was read
  }

  Status result(lmp::CmdContext& ctx) {
    if (!ctx.result) return Status::Ok;
    lmp::JsonWriter& w = *ctx.result;
    static const char* const kPhases[] = {"idle", "busy", "done", "failed"};
    w.u32("seq", job_.seq);
    w.str("state", kPhases[static_cast<uint8_t>(job_.phase)]);
    w.str("what", job_.what == What::Find ? "find" : job_.what == What::Open ? "open" : "");
    if (job_.phase == Phase::Failed) {
      w.str("error", lmp::statusName(job_.error));
      if (job_.http) w.i32("http", job_.http);
    }
    if (job_.phase != Phase::Done || !mem_) return Status::Ok;
    job_.usedMs = nowMs_;
    const bool dlna = job_.kind == net::Kind::Dlna;
    const uint32_t next = dlna ? job_.from + page_.walked : page_.seen;
    // A media server that does not say how many there are gave as many as were asked: more may follow.
    const bool more = page_.more || (dlna && (page_.total ? page_.total > next : page_.walked >= kAsk));
    w.str("kind", net::kindName(job_.kind));
    if (job_.what == What::Open && reader_.alone()) w.boolean("alone", true);
    if (page_.title[0]) w.str("title", page_.title);
    if (page_.image[0]) w.str("image", page_.image);
    w.u32("from", job_.from);
    w.u32("count", page_.count);
    if (more) w.u32("next", next);
    if (page_.total) w.u32("total", page_.total);
    w.beginArray("items");
    if (page_.len) w.raw(lmp::StringView(page_.out, page_.len));
    w.endArray();
    return Status::Ok;
  }

  // ---------------------------------------------------------------- Spotify

  // The login made on the page of Spotify, or none: kept on file, and never given back.
  Status spotKeep(const char* login) {
    lmp::IStorage* storage = ctx().storage;
    if (!storage) return Status::Unsupported;
    const Status s = login ? storage->writeFile(kSpotFile, lmp::StringView(login)) : storage->remove(kSpotFile);
    if (login && s != Status::Ok) return s;
    spotIn_ = login != nullptr;
    if (spot_) spot_[0] = '\0';
    markChanged();
    return Status::Ok;
  }

  // The pass the page shows to Spotify: the one in hand while it lasts two more minutes, else a
  // new one, asked with the login. Who asked asks again when the command is over.
  Status spotPass(lmp::CmdContext& ctx) {
    if (!spotIn_) return Status::Denied;
    if (spot_ && spot_[0] && static_cast<int32_t>(spotUntilMs_ - nowMs_) > 120000) {
      if (ctx.result) {
        ctx.result->str("token", spot_);
        ctx.result->u32("sec", (spotUntilMs_ - nowMs_) / 1000);
      }
      return Status::Ok;
    }
    if (spotAsking_) return Status::Busy;
    lmp::IHttpClientService* http = this->ctx().http;
    if (!http || !http->ready()) return Status::Denied;
    if (!http->secure()) return Status::Unsupported;
    if (cfg_->spotifyId.empty()) {
      ctx.errorField = "spotifyId";
      return Status::Invalid;
    }
    if (!spot_) spot_ = static_cast<char*>(lmp::hal::allocLarge(kSpotCap));
    if (!spot_) return Status::NoMem;
    char login[256];
    size_t size = 0;
    if (this->ctx().storage->readFile(kSpotFile, login, sizeof(login), size) != Status::Ok || !size) return spotOver();
    char* ask = spot_ + kPassCap;
    const int len = snprintf(ask, kAskCap, "grant_type=refresh_token&refresh_token=%s&client_id=%s", login,
                             cfg_->spotifyId.c_str());
    if (len <= 0 || static_cast<size_t>(len) >= kAskCap) return Status::Invalid;
    lmp::HttpFetch what;
    what.url = kSpotUrl;
    what.method = lmp::hal::HttpMethod::Post;
    what.contentType = "application/x-www-form-urlencoded";
    what.body = lmp::StringView(ask, static_cast<size_t>(len));
    what.out = ask + kAskCap;
    what.cap = kSpotCap - kPassCap - kAskCap;
    what.timeoutMs = 12000;
    what.quiet = true;
    spotAsking_ = true;
    const Status s = http->fetch(what, [this](const lmp::HttpAnswer& answer) { spotAnswered(answer); });
    if (s != Status::Ok) {
      spotAsking_ = false;
      return s;
    }
    spotRef_ = ctx.ref;
    return ctx.ref ? Status::Pending : Status::Ok;
  }

  void spotAnswered(const lmp::HttpAnswer& a) {
    spotAsking_ = false;
    Status outcome = a.result != Status::Ok ? a.result : Status::Io;
    if (a.good()) {
      const lmp::JsonValue v = lmp::JsonValue::parse(lmp::StringView(spot_ + kPassCap + kAskCap, a.length));
      char login[256] = "";
      if (v["access_token"].getString(spot_, kPassCap) && spot_[0] && strlen(spot_) + 1 < kPassCap) {
        spotUntilMs_ = nowMs_ + static_cast<uint32_t>(v["expires_in"].asInt(3600)) * 1000;
        outcome = Status::Ok;
        // Spotify gives a new login with the pass, and the one used is good no more.
        if (v["refresh_token"].getString(login, sizeof(login)) && login[0] &&
            ctx().storage->writeFile(kSpotFile, lmp::StringView(login)) != Status::Ok) {
          LMP_LOGE(ctx().log, "spotify: the new login not written: it has to be made again");
        }
      } else {
        spot_[0] = '\0';
      }
    } else if (a.status == 400 || a.status == 401) {
      spotOver();
      outcome = Status::Denied;
    }
    if (spotRef_ && kernel_) kernel_->events().publish(lmp::commandDone(spotRef_, outcome));
    spotRef_ = 0;
  }

  // Spotify does not know the login any more: the owner makes it again from the page.
  Status spotOver() {
    LMP_LOGW(ctx().log, "spotify: the login is over");
    spotKeep(nullptr);
    return Status::Denied;
  }

  Settings cfg_;
  lmp::Kernel* kernel_ = nullptr;
  uint16_t favs_ = 0, places_ = 0;
  size_t favBytes_ = 0, placeBytes_ = 0;
  uint32_t nowMs_ = 0;

  Job job_;
  char* mem_ = nullptr;
  net::Page page_;
  net::Reader reader_;
  lmp::hal::HttpHeader soap_[1];
  char at_[200] = "";
  // A question is travelling: its answer is read through the memory, in another context, until
  // its end is told here. stopped_ is written there and read here after.
  bool asking_ = false;
  volatile bool stopped_ = false;

  // Spotify: the pass in hand and until when, the memory of a question, whether a login is kept.
  char* spot_ = nullptr;
  uint32_t spotUntilMs_ = 0, spotRef_ = 0;
  bool spotIn_ = false, spotAsking_ = false;
};

void Settings::applied() {
  if (owner) owner->onSettings();
}

}  // namespace espwebmedia

LMP_REGISTER_MODULE(espwebmedia, espwebmedia::EspWebMedia)

#endif  // LMP_FEATURE_PROBE && LMP_FEATURE_HTTPCLIENT
