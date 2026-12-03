// EspWebMedia - what there is to listen to and to watch on a network, read for the page: the
// folders of a media server (DLNA), the index of a folder on the web, the episodes of a podcast,
// a playlist, the channels of a list of television.
// A page cannot ask these to the devices of a house, the board can: it reads the answer as it
// arrives, through a window of a few kilobytes, and keeps a page of entries as JSON. Only how
// each answer is read is here: who asks, and when, is the module.
#pragma once

#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

namespace espwebmedia {
namespace net {

inline char lower(char c) { return c >= 'A' && c <= 'Z' ? static_cast<char>(c + 32) : c; }

// True when text begins with word, whatever the case of its letters.
inline bool begins(const char* text, const char* word) {
  for (; *word; ++text, ++word) {
    if (lower(*text) != lower(*word)) return false;
  }
  return true;
}

// Where word is in [text, end), whatever the case: the last place when last. Null when not there.
inline const char* seek(const char* text, const char* end, const char* word, bool last = false) {
  const size_t n = strlen(word);
  const char* found = nullptr;
  for (const char* p = text; p + n <= end; ++p) {
    if (begins(p, word)) {
      if (!last) return p;
      found = p;
    }
  }
  return found;
}

// A text cut to its room without breaking a character of more than one byte.
inline void copyText(char* out, size_t cap, const char* text, size_t len) {
  size_t n = len < cap - 1 ? len : cap - 1;
  while (n > 0 && n < len && (static_cast<uint8_t>(text[n]) & 0xC0) == 0x80) --n;
  memcpy(out, text, n);
  out[n] = '\0';
}

// &amp; &lt; &#233; and the like become their characters, in place.
inline void decode(char* text) {
  char* out = text;
  for (const char* in = text; *in;) {
    if (*in != '&') {
      *out++ = *in++;
      continue;
    }
    const char* end = strchr(in, ';');
    if (!end || end - in > 9) {
      *out++ = *in++;
      continue;
    }
    uint32_t code = 0;
    if (in[1] == '#') {
      code = in[2] == 'x' || in[2] == 'X' ? strtoul(in + 3, nullptr, 16) : strtoul(in + 2, nullptr, 10);
    } else if (begins(in, "&amp;")) {
      code = '&';
    } else if (begins(in, "&lt;")) {
      code = '<';
    } else if (begins(in, "&gt;")) {
      code = '>';
    } else if (begins(in, "&quot;")) {
      code = '"';
    } else if (begins(in, "&apos;")) {
      code = '\'';
    } else if (begins(in, "&nbsp;")) {
      code = ' ';
    }
    if (!code || code > 0x10FFFF) {
      *out++ = *in++;
      continue;
    }
    // Never longer than what it takes the place of: "&#9;" is four characters, a code up to
    // 0x10FFFF four bytes.
    if (code < 0x80) {
      *out++ = static_cast<char>(code);
    } else if (code < 0x800) {
      *out++ = static_cast<char>(0xC0 | (code >> 6));
      *out++ = static_cast<char>(0x80 | (code & 0x3F));
    } else if (code < 0x10000) {
      *out++ = static_cast<char>(0xE0 | (code >> 12));
      *out++ = static_cast<char>(0x80 | ((code >> 6) & 0x3F));
      *out++ = static_cast<char>(0x80 | (code & 0x3F));
    } else {
      *out++ = static_cast<char>(0xF0 | (code >> 18));
      *out++ = static_cast<char>(0x80 | ((code >> 12) & 0x3F));
      *out++ = static_cast<char>(0x80 | ((code >> 6) & 0x3F));
      *out++ = static_cast<char>(0x80 | (code & 0x3F));
    }
    in = end + 1;
  }
  *out = '\0';
}

// A text as a person reads it: no tags, no CDATA marks, one space where there were many.
inline void plain(char* text) {
  char* out = text;
  bool tag = false, space = true;
  for (const char* in = text; *in; ++in) {
    if (begins(in, "<![CDATA[")) {
      in += 8;
      continue;
    }
    if (in[0] == ']' && in[1] == ']' && in[2] == '>') {
      in += 2;
      continue;
    }
    if (*in == '<') {
      tag = true;
    } else if (*in == '>' && tag) {
      tag = false;
    } else if (!tag) {
      const bool blank = *in == ' ' || *in == '\t' || *in == '\r' || *in == '\n';
      if (!blank || !space) *out++ = blank ? ' ' : *in;
      space = blank;
    }
  }
  while (out > text && out[-1] == ' ') --out;
  *out = '\0';
  decode(text);
}

// %20 and the like, for a name to show: an address is never changed.
inline void unpercent(char* text) {
  char* out = text;
  for (const char* in = text; *in; ++in) {
    if (in[0] == '%' && in[1] && in[2]) {
      char hex[3] = {in[1], in[2], '\0'};
      char* stop = nullptr;
      const long v = strtol(hex, &stop, 16);
      if (stop == hex + 2 && v >= 0x20) {
        *out++ = static_cast<char>(v);
        in += 2;
        continue;
      }
    }
    *out++ = *in;
  }
  *out = '\0';
}

// The value of an attribute of the tag that opens at el: name="value" or name='value'.
inline bool attribute(const char* el, const char* end, const char* name, char* out, size_t cap) {
  const char* close = static_cast<const char*>(memchr(el, '>', static_cast<size_t>(end - el)));
  if (!close) close = end;
  const size_t n = strlen(name);
  for (const char* p = el + 1; p + n + 2 < close; ++p) {
    if ((p[-1] != ' ' && p[-1] != '\t' && p[-1] != '\n' && p[-1] != '\r') || !begins(p, name)) continue;
    const char* q = p + n;
    while (q < close && *q == ' ') ++q;
    if (q >= close || *q != '=') continue;
    ++q;
    while (q < close && *q == ' ') ++q;
    if (q >= close || (*q != '"' && *q != '\'')) continue;
    const char quote = *q++;
    const char* stop = static_cast<const char*>(memchr(q, quote, static_cast<size_t>(close - q)));
    if (!stop) return false;
    copyText(out, cap, q, static_cast<size_t>(stop - q));
    decode(out);
    return true;
  }
  return false;
}

// The text between <tag ...> and </tag>, the first one in [el, end).
inline bool tagText(const char* el, const char* end, const char* tag, char* out, size_t cap) {
  char open[40], shut[40];
  snprintf(open, sizeof(open), "<%s", tag);
  snprintf(shut, sizeof(shut), "</%s>", tag);
  const size_t n = strlen(open);
  for (const char* p = el; (p = seek(p, end, open)) != nullptr; ++p) {
    if (p + n >= end || (p[n] != '>' && p[n] != ' ')) continue;   // "<title" of "<titles"
    const char* from = static_cast<const char*>(memchr(p, '>', static_cast<size_t>(end - p)));
    if (!from) return false;
    ++from;
    const char* to = seek(from, end, shut);
    if (!to) return false;
    copyText(out, cap, from, static_cast<size_t>(to - from));
    plain(out);
    return true;
  }
  return false;
}

// "1:02:03", "02:03" or "123" as seconds.
inline uint32_t secondsOf(const char* text) {
  uint32_t total = 0, part = 0;
  for (const char* p = text; *p; ++p) {
    if (*p >= '0' && *p <= '9') {
      part = part * 10 + static_cast<uint32_t>(*p - '0');
    } else if (*p == ':') {
      total = (total + part) * 60;
      part = 0;
    } else {
      break;   // the thousandths of a media server
    }
  }
  return total + part;
}

// An address a page is given against the one it was found at. One that says its own way of
// travelling (http, but also rtsp, udp, rtmp: a list of television has them) is taken as it is.
// False when it does not fit.
inline bool resolve(const char* base, const char* href, char* out, size_t cap) {
  int n;
  const char* way = strstr(href, "://");
  if (way && way > href && way - href < 8) {
    n = snprintf(out, cap, "%s", href);
  } else {
    const char* host = strstr(base, "://");
    if (!host) return false;
    const char* path = strchr(host + 3, '/');
    const size_t origin = path ? static_cast<size_t>(path - base) : strlen(base);
    if (href[0] == '/' && href[1] == '/') {
      n = snprintf(out, cap, "%.*s%s", static_cast<int>(host - base + 1), base, href);
    } else if (href[0] == '/') {
      n = snprintf(out, cap, "%.*s%s", static_cast<int>(origin), base, href);
    } else {
      // Beside the page: its address up to the last slash, without what it was asked with.
      size_t dir = strcspn(base, "?#");
      while (dir > origin && base[dir - 1] != '/') --dir;
      if (href[0] == '.' && href[1] == '/') href += 2;
      n = snprintf(out, cap, "%.*s%s%s", static_cast<int>(dir > origin ? dir : origin), base,
                   dir > origin ? "" : "/", href);
    }
  }
  return n > 0 && static_cast<size_t>(n) < cap;
}

// 'a' a file to listen to, 'v' one to watch, 'l' a playlist to open, 0 neither: by the end of
// the address.
inline char kindOf(const char* url) {
  const size_t len = strcspn(url, "?#");
  const char* dot = nullptr;
  for (size_t i = len; i > 0 && url[i - 1] != '/'; --i) {
    if (url[i - 1] == '.') {
      dot = url + i;
      break;
    }
  }
  if (!dot) return 0;
  char ext[8] = "";
  for (size_t i = 0; i < sizeof(ext) - 1 && dot + i < url + len; ++i) ext[i] = lower(dot[i]);
  static const char* const kAudio[] = {"mp3", "m4a", "m4b", "aac", "ogg", "oga", "opus", "flac", "wav", "weba"};
  static const char* const kVideo[] = {"mp4", "m4v", "webm", "mkv", "mov", "ogv", "m3u8"};
  static const char* const kLists[] = {"m3u", "pls"};
  for (const char* e : kAudio) {
    if (strcmp(ext, e) == 0) return 'a';
  }
  for (const char* e : kVideo) {
    if (strcmp(ext, e) == 0) return 'v';
  }
  for (const char* e : kLists) {
    if (strcmp(ext, e) == 0) return 'l';
  }
  return 0;
}

// The name of what an address ends with, to show when nothing better is told.
inline void nameOf(const char* url, char* out, size_t cap) {
  size_t len = strcspn(url, "?#");
  while (len > 0 && url[len - 1] == '/') --len;
  size_t from = len;
  while (from > 0 && url[from - 1] != '/') --from;
  copyText(out, cap, url + from, len - from);
  unpercent(out);
}

// "192.168.1.20:8200" of "http://192.168.1.20:8200/desc.xml".
inline void hostOf(const char* url, char* out, size_t cap) {
  const char* host = strstr(url, "://");
  host = host ? host + 3 : url;
  copyText(out, cap, host, strcspn(host, "/?#"));
}

// ---------------------------------------------------------------- a page of entries

// The entries found, as JSON objects one after the other, for the answer of a command.
//   {"k":"d","t":"Album","u":"address","i":"id","n":"note","l":"picture","s":123}
// k: 'd' a folder, 'a' audio, 'v' video, 'l' a playlist to open, 's' a media server, 'c' a
// channel of a list of television, 'g' a group of channels.
struct Page {
  char* out = nullptr;
  size_t cap = 0, len = 0;
  uint16_t skip = 0;     // entries to pass over: the pages before this one
  uint16_t seen = 0;     // entries taken: passed over or written
  uint16_t count = 0;    // entries written
  uint16_t walked = 0;   // a media server: the children of the folder that were read, any kind
  uint32_t total = 0;    // how many the server says there are, when it says
  bool more = false;     // others were there, and no room
  char title[64] = "";   // of the folder, of the podcast
  char image[200] = "";  // of the podcast

  void begin(char* buffer, size_t size, uint16_t from) {
    out = buffer;
    cap = size;
    len = 0;
    skip = from;
    seen = count = walked = 0;
    total = 0;
    more = false;
    title[0] = image[0] = '\0';
    if (out && cap) out[0] = '\0';
  }

  size_t text(size_t at, const char* name, const char* value) {
    at += static_cast<size_t>(snprintf(out + at, cap - at, ",\"%s\":\"", name));
    for (const char* p = value; *p; ++p) {
      const uint8_t c = static_cast<uint8_t>(*p);
      if (c == '"' || c == '\\') out[at++] = '\\';
      out[at++] = c < 0x20 ? ' ' : static_cast<char>(c);
    }
    out[at++] = '"';
    return at;
  }

  // False when the page is full: nothing more needs to be read.
  bool add(char kind, const char* name, const char* url, const char* id = "", const char* note = "",
           uint32_t seconds = 0, const char* art = "") {
    if (seen < skip) {
      ++seen;
      return true;
    }
    // Every character may take two, and the names around them.
    const size_t need = 2 * (strlen(name) + strlen(url) + strlen(id) + strlen(note) + strlen(art)) + 80;
    if (len + need >= cap) {
      more = true;
      return false;
    }
    size_t at = len;
    at += static_cast<size_t>(snprintf(out + at, cap - at, "%s{\"k\":\"%c\"", count ? "," : "", kind));
    at = text(at, "t", name);
    if (url[0]) at = text(at, "u", url);
    if (id[0]) at = text(at, "i", id);
    if (note[0]) at = text(at, "n", note);
    if (art[0]) at = text(at, "l", art);
    if (seconds) at += static_cast<size_t>(snprintf(out + at, cap - at, ",\"s\":%lu", static_cast<unsigned long>(seconds)));
    out[at++] = '}';
    out[at] = '\0';
    len = at;
    ++seen;
    ++count;
    return true;
  }
};

// ---------------------------------------------------------------- the window

// The last characters that arrived. When it is full the oldest half goes: an element larger
// than the window is lost, the ones after it are read.
struct Window {
  char* text = nullptr;
  size_t cap = 0, len = 0;

  void begin(char* buffer, size_t size) {
    text = buffer;
    cap = size;
    len = 0;
    if (text && cap) text[0] = '\0';
  }
  void put(char c) {
    if (len + 1 >= cap) {
      const size_t gone = cap / 2;
      memmove(text, text + gone, len - gone);
      len -= gone;
    }
    text[len++] = c;
    text[len] = '\0';
  }
  bool ends(const char* word) const {
    const size_t n = strlen(word);
    return len >= n && begins(text + len - n, word);
  }
  void cut(size_t at) {
    len = at;
    text[at] = '\0';
  }
  void clear() { cut(0); }
};

// Auto: told by the answer itself. Server: the description of a media server, which says its
// name and where its folders are asked. Iptv: a list of channels of television, with groups.
// Audio, Video, Mjpeg, Photo: not something to read but something to play or to show, for the
// page: sound, a film or a stream, the pictures of a camera one after the other, one picture.
enum class Kind : uint8_t { Auto, Dlna, Web, Feed, List, Server, Iptv, Audio, Video, Mjpeg, Photo, Unknown };

inline const char* kindName(Kind k) {
  switch (k) {
    case Kind::Dlna:   return "dlna";
    case Kind::Web:    return "web";
    case Kind::Feed:   return "feed";
    case Kind::List:   return "list";
    case Kind::Server: return "srv";
    case Kind::Iptv:   return "iptv";
    case Kind::Audio:  return "audio";
    case Kind::Video:  return "video";
    case Kind::Mjpeg:  return "mjpeg";
    case Kind::Photo:  return "photo";
    case Kind::Auto:   return "";
    default:           return "none";
  }
}

// The kinds that can be asked for; any other word is Auto.
inline Kind kindFrom(const char* word) {
  for (Kind k : {Kind::Dlna, Kind::Web, Kind::Feed, Kind::List, Kind::Server, Kind::Iptv}) {
    if (strcmp(word, kindName(k)) == 0) return k;
  }
  return Kind::Auto;
}

// Reads an answer as it arrives and fills a page. One of them for one answer.
class Reader {
 public:
  // window: a buffer of the caller, for the time of the answer. base: where the answer comes
  // from, valid for that time too.
  void begin(Kind kind, const char* base, Page* page, char* window, size_t windowSize) {
    kind_ = kind;
    base_ = base;
    page_ = page;
    w_.begin(window, windowSize);
    entity_ = 0;
    skipping_ = nullptr;
    items_ = pls_ = found_ = markup_ = alone_ = false;
    head_ = 0;
    extinf_[0] = pending_[0] = name_[0] = control_[0] = logo_[0] = group_[0] = '\0';
    extSeconds_ = 0;
    iptv_ = kind == Kind::Iptv;
    grouped_ = -1;
    filter_ = "";
    groups_ = nullptr;
    groupCap_ = groupLen_ = 0;
  }

  // What is wanted of a list of television. Nothing: its groups, counted in table (a buffer of
  // the caller, for the time of the answer), or its channels when it has no groups. "g:Name":
  // the channels of a group. "q:word": the channels with a word in their name.
  void filter(const char* what, char* table, size_t cap) {
    filter_ = what;
    groups_ = table;
    groupCap_ = cap;
  }

  Kind kind() const { return kind_; }
  // A list was asked and a page of a site arrived.
  bool markup() const { return markup_; }
  // What answered asks not to be shown inside another page.
  bool alone() const { return alone_; }

  // A header of the answer: what it says to be, when nobody told.
  void header(const char* name, const char* value) {
    // A page that asks not to be shown inside another one: the television shows pages so.
    if ((begins(name, "X-Frame-Options") && !name[15]) ||
        (begins(name, "Content-Security-Policy") && !name[23] && seek(value, value + strlen(value), "frame-ancestors"))) {
      alone_ = true;
    }
    if (kind_ != Kind::Auto || !begins(name, "Content-Type") || name[12]) return;
    const char* end = value + strlen(value);
    if (seek(value, end, "mpegurl") || seek(value, end, "scpls")) kind_ = Kind::List;
    else if (begins(value, "multipart/x-mixed-replace")) kind_ = Kind::Mjpeg;
    else if (begins(value, "image/")) kind_ = Kind::Photo;
    else if (begins(value, "video/")) kind_ = Kind::Video;
    else if (begins(value, "audio/") || begins(value, "application/ogg")) kind_ = Kind::Audio;
    else if (seek(value, end, "rss") || seek(value, end, "atom")) kind_ = Kind::Feed;
    else if (begins(value, "text/html")) kind_ = Kind::Web;
  }

  // False when nothing more is wanted: the page is full, or the answer is not something to read.
  bool feed(const uint8_t* data, size_t size) {
    for (size_t i = 0; i < size; ++i) {
      const char c = static_cast<char>(data[i]);
      if (kind_ == Kind::Auto ? !sniff(c) : !one(c)) return false;
    }
    return true;
  }

  // The answer is over: what was waiting for its end.
  void end() {
    if (kind_ == Kind::Auto) settle();
    if (kind_ == Kind::List || kind_ == Kind::Iptv) {
      if (w_.len) line();
      if (pending_[0]) emitPending("");
      // The groups of a list of television, each with how many channels it has.
      for (size_t at = 0; at < groupLen_;) {
        const char* name = groups_ + at + 2;
        char count[8];
        snprintf(count, sizeof(count), "%u", static_cast<unsigned>(static_cast<uint8_t>(groups_[at]) | (static_cast<uint8_t>(groups_[at + 1]) << 8)));
        at += strlen(name) + 3;
        if (!page_->add('g', name, "", "", count)) break;
      }
    } else if (kind_ == Kind::Server && control_[0]) {
      char host[48];
      hostOf(base_, host, sizeof(host));
      page_->add('s', name_[0] ? name_ : host, control_, "", host);
    }
  }

 private:
  // The kind of an answer nobody told the kind of, from how it begins.
  bool sniff(char c) {
    w_.put(c);
    if (w_.len < 200 && w_.len + 1 < w_.cap) return true;
    return settle();
  }

  bool settle() {
    const char* t = w_.text;
    const char* end = t + w_.len;
    // Sound itself: the marks of MP3, Ogg, FLAC, WAV, of a stream that says its name, or bytes
    // that are not text.
    const uint8_t b0 = static_cast<uint8_t>(t[0]), b1 = w_.len > 1 ? static_cast<uint8_t>(t[1]) : 0;
    size_t odd = 0;
    for (const char* p = t; p < end; ++p) {
      const uint8_t b = static_cast<uint8_t>(*p);
      if (b < 9 || (b > 13 && b < 32)) ++odd;
    }
    // A picture, the pictures of a camera, a film: by their first bytes.
    if ((b0 == 0xFF && b1 == 0xD8) || begins(t + 1, "PNG") || begins(t, "GIF8")) {
      kind_ = Kind::Photo;
      return false;
    }
    if (begins(t, "--") && seek(t, end, "image/")) {
      kind_ = Kind::Mjpeg;
      return false;
    }
    if ((w_.len > 8 && begins(t + 4, "ftyp")) || (b0 == 0x1A && b1 == 0x45) || begins(t, "FLV") ||
        (b0 == 0x47 && w_.len > 188 && t[188] == 0x47)) {
      kind_ = Kind::Video;
      return false;
    }
    if (begins(t, "ID3") || begins(t, "OggS") || begins(t, "fLaC") || begins(t, "RIFF") || begins(t, "ICY ") ||
        (b0 == 0xFF && (b1 & 0xE0) == 0xE0) || odd > w_.len / 8) {
      kind_ = Kind::Audio;
      return false;
    }
    const char* p = t;
    if (static_cast<uint8_t>(p[0]) == 0xEF) p += 3;   // the mark some editors put first
    while (p < end && (*p == ' ' || *p == '\r' || *p == '\n' || *p == '\t')) ++p;
    if (begins(p, "#EXTM3U") || begins(p, "#EXTINF") || begins(p, "[playlist]") || begins(p, "http://") ||
        begins(p, "https://")) {
      kind_ = Kind::List;
    } else if (seek(p, end, "urn:schemas-upnp-org:device-1-0")) {
      kind_ = Kind::Server;
    } else if (seek(p, end, "<rss") || seek(p, end, "<feed") || seek(p, end, "<channel")) {
      kind_ = Kind::Feed;
    } else if (seek(p, end, "<html") || seek(p, end, "<!doctype html") || seek(p, end, "<head") ||
               seek(p, end, "<a ") || seek(p, end, "<body")) {
      kind_ = Kind::Web;
    } else if (begins(p, "<?xml")) {
      kind_ = Kind::Feed;
    } else {
      kind_ = Kind::Unknown;
      return false;
    }
    // What was kept while looking is read again as its kind.
    char first[208];
    const size_t n = w_.len < sizeof(first) ? w_.len : sizeof(first);
    memcpy(first, w_.text, n);
    w_.clear();
    for (size_t i = 0; i < n; ++i) {
      if (!one(first[i])) return false;
    }
    return true;
  }

  bool one(char c) {
    switch (kind_) {
      case Kind::Dlna:   return dlna(c);
      case Kind::Web:    return web(c);
      case Kind::Feed:   return feedChar(c);
      case Kind::List:
      case Kind::Iptv:   return listChar(c);
      case Kind::Server: return server(c);
      default:           return false;
    }
  }

  // ---- a media server: the answer of Browse. The list is XML written inside XML: its marks
  // arrive as &lt; and &gt;, and become marks as they are read.
  bool dlna(char c) {
    if (entity_ && c != '&') {
      ent_[entity_++] = c;
      ent_[entity_] = '\0';
      if (c != ';' && entity_ < sizeof(ent_) - 1) return true;
      char got = 0;
      if (strcmp(ent_, "&lt;") == 0) got = '<';
      else if (strcmp(ent_, "&gt;") == 0) got = '>';
      else if (strcmp(ent_, "&amp;") == 0) got = '&';
      else if (strcmp(ent_, "&quot;") == 0) got = '"';
      else if (strcmp(ent_, "&apos;") == 0) got = '\'';
      if (got) {
        entity_ = 0;
        return dlnaPut(got);
      }
      return dlnaFlush();
    }
    if (c == '&') {
      if (entity_ && !dlnaFlush()) return false;
      ent_[0] = c;
      entity_ = 1;
      return true;
    }
    return dlnaPut(c);
  }

  // What looked like a mark written out and was not one: as it arrived.
  bool dlnaFlush() {
    const size_t n = entity_;
    entity_ = 0;
    for (size_t i = 0; i < n; ++i) {
      if (!dlnaPut(ent_[i])) return false;
    }
    return true;
  }

  bool dlnaPut(char c) {
    w_.put(c);
    if (c != '>') return true;
    const bool folder = w_.ends("</container>");
    if (folder || w_.ends("</item>")) {
      const char* end = w_.text + w_.len;
      const char* el = seek(w_.text, end, folder ? "<container" : "<item", true);
      if (el && !(folder ? dlnaFolder(el, end) : dlnaItem(el, end))) return false;
      ++page_->walked;
      w_.clear();
    } else if (w_.ends("</TotalMatches>")) {
      const char* el = seek(w_.text, w_.text + w_.len, "<TotalMatches>", true);
      if (el) page_->total = static_cast<uint32_t>(strtoul(el + 14, nullptr, 10));
      w_.clear();
    }
    return true;
  }

  bool dlnaFolder(const char* el, const char* end) {
    char id[200] = "", name[96] = "", count[12] = "";
    attribute(el, end, "id", id, sizeof(id));
    tagText(el, end, "dc:title", name, sizeof(name));
    attribute(el, end, "childCount", count, sizeof(count));
    if (!id[0]) return true;
    return page_->add('d', name[0] ? name : id, "", id, count);
  }

  bool dlnaItem(const char* el, const char* end) {
    char type[64] = "", name[96] = "", who[64] = "", url[300] = "", time[20] = "", art[200] = "";
    tagText(el, end, "upnp:class", type, sizeof(type));
    // The address: the first one that is sound or film, or the first one of an entry that says
    // to be one of the two.
    const char* chosen = nullptr;
    char how = 0;
    const bool film = seek(type, type + strlen(type), "videoItem") != nullptr;
    for (const char* r = el; (r = seek(r, end, "<res")) != nullptr; ++r) {
      char info[96] = "";
      attribute(r, end, "protocolInfo", info, sizeof(info));
      const char* last = info + strlen(info);
      const bool sound = seek(info, last, "audio/") || seek(info, last, "application/ogg");
      if (sound || seek(info, last, "video/")) {
        chosen = r;
        how = sound ? 'a' : 'v';
        break;
      }
      if (!chosen && (film || seek(type, type + strlen(type), "audioItem"))) {
        chosen = r;
        how = film ? 'v' : 'a';
      }
    }
    if (!chosen) return true;   // a picture, a text: nothing to play
    const char* from = static_cast<const char*>(memchr(chosen, '>', static_cast<size_t>(end - chosen)));
    const char* to = from ? seek(from, end, "</res>") : nullptr;
    if (!to) return true;
    copyText(url, sizeof(url), from + 1, static_cast<size_t>(to - from - 1));
    plain(url);
    if (!begins(url, "http://") && !begins(url, "https://")) return true;
    tagText(el, end, "dc:title", name, sizeof(name));
    if (!tagText(el, end, "upnp:artist", who, sizeof(who))) tagText(el, end, "dc:creator", who, sizeof(who));
    attribute(chosen, end, "duration", time, sizeof(time));
    // A picture too long for its room is no picture: half an address shows nothing.
    if (tagText(el, end, "upnp:albumArtURI", art, sizeof(art)) && (strlen(art) > 190 || !begins(art, "http"))) art[0] = '\0';
    if (!name[0]) nameOf(url, name, sizeof(name));
    return page_->add(how, name, url, "", who, secondsOf(time), art);
  }

  // ---- the description of a media server: its name, and where its folders are asked.
  bool server(char c) {
    w_.put(c);
    if (c != '>') return true;
    const char* end = w_.text + w_.len;
    if (!name_[0] && w_.ends("</friendlyName>")) {
      tagText(w_.text, end, "friendlyName", name_, sizeof(name_));
    } else if (!found_ && w_.ends("</serviceType>")) {
      found_ = seek(w_.text, end, ":service:ContentDirectory:", true) != nullptr;
      if (!found_) w_.clear();
    } else if (found_ && !control_[0] && w_.ends("</controlURL>")) {
      char path[160] = "";
      const char* el = seek(w_.text, end, "<controlURL", true);
      if (el) tagText(el, end, "controlURL", path, sizeof(path));
      if (!path[0] || !resolve(base_, path, control_, sizeof(control_))) control_[0] = '\0';
    } else if (w_.ends("</service>")) {
      if (found_ && !control_[0]) found_ = false;
      w_.clear();
    }
    return !(name_[0] && control_[0]);   // both known: the rest is not needed
  }

  // ---- the index of a folder on the web: its links.
  bool web(char c) {
    w_.put(c);
    if (c != '>') return true;
    if (!items_ && !page_->title[0] && w_.ends("</title>")) {
      tagText(w_.text, w_.text + w_.len, "title", page_->title, sizeof(page_->title));
      return true;
    }
    if (!w_.ends("</a>")) return true;
    const char* end = w_.text + w_.len;
    const char* el = seek(w_.text, end, "<a ", true);
    if (el && !webLink(el, end)) return false;
    w_.clear();
    items_ = true;
    return true;
  }

  bool webLink(const char* el, const char* end) {
    char href[240] = "", url[300] = "", name[96] = "";
    if (!attribute(el, end, "href", href, sizeof(href)) || !href[0]) return true;
    // The links of an index that are not its files: sorting, the folder above, the page itself.
    if (href[0] == '?' || href[0] == '#' || begins(href, "../") || strcmp(href, "..") == 0 || strcmp(href, "./") == 0 ||
        begins(href, "mailto:") || begins(href, "javascript:") || (strstr(href, "://") && !begins(href, "http"))) {
      return true;
    }
    const size_t length = strcspn(href, "?#");
    const bool folder = length > 0 && href[length - 1] == '/';
    const char kind = folder ? 'd' : kindOf(href);
    if (!kind) return true;
    // A folder asked without its last slash: the server answered from the address with it, and
    // what is beside its files is inside it.
    char at[304];
    const char* base = base_;
    size_t here = strcspn(base_, "?#");
    size_t seg = here;
    while (seg > 0 && base_[seg - 1] != '/') --seg;
    if (here > seg && !memchr(base_ + seg, '.', here - seg) && here + 2 < sizeof(at)) {
      snprintf(at, sizeof(at), "%.*s/", static_cast<int>(here), base_);
      base = at;
      ++here;
    } else {
      here = seg;
    }
    if (!resolve(base, href, url, sizeof(url))) return true;
    if (folder) {
      // Only what is inside this index: not another site, not the folder above, not itself.
      const size_t n = strcspn(url, "?#");
      if (n <= here || strncmp(url, base, here) != 0) return true;
    }
    const char* from = static_cast<const char*>(memchr(el, '>', static_cast<size_t>(end - el)));
    if (from) {
      copyText(name, sizeof(name), from + 1, static_cast<size_t>(end - from - 1));
      plain(name);
    }
    size_t n = strlen(name);
    if (folder && n > 1 && name[n - 1] == '/') name[--n] = '\0';
    if (!name[0]) nameOf(url, name, sizeof(name));
    if (!name[0]) return true;
    return page_->add(kind, name, url);
  }

  // ---- a podcast: the episodes of its feed. The long texts are not kept: the window would not
  // hold the address of an episode, which comes after them.
  bool feedChar(char c) {
    if (skipping_) {
      // Only the end of what is passed over is looked for, in the last characters.
      memmove(tail_, tail_ + 1, sizeof(tail_) - 2);
      tail_[sizeof(tail_) - 2] = c;
      const size_t n = strlen(skipping_);
      if (c == '>' && begins(tail_ + sizeof(tail_) - 1 - n, skipping_)) skipping_ = nullptr;
      return true;
    }
    w_.put(c);
    if (c != '>') return true;
    static const char* const kLong[][2] = {{"<description", "</description>"},
                                           {"<content:encoded", "</content:encoded>"},
                                           {"<itunes:summary", "</itunes:summary>"},
                                           {"<media:description", "</media:description>"},
                                           {"<content", "</content>"},
                                           {"<summary", "</summary>"}};
    const char* end = w_.text + w_.len;
    const char* tag = end - 1;
    while (tag > w_.text && *tag != '<') --tag;
    if (w_.len > 1 && end[-2] != '/') {
      for (const auto& pair : kLong) {
        const size_t n = strlen(pair[0]);
        if (!begins(tag, pair[0]) || (tag[n] != '>' && tag[n] != ' ')) continue;
        w_.cut(static_cast<size_t>(tag - w_.text));
        memset(tail_, 0, sizeof(tail_));
        skipping_ = pair[1];
        return true;
      }
    }
    const bool entry = w_.ends("</entry>");
    if (entry || w_.ends("</item>")) {
      const char* el = seek(w_.text, end, entry ? "<entry" : "<item", true);
      if (el && !episode(el, end)) return false;
      w_.clear();
      items_ = true;
      return true;
    }
    if (items_) return true;
    // Before the first episode: the name and the picture of the podcast.
    if (!page_->title[0] && w_.ends("</title>")) {
      tagText(w_.text, end, "title", page_->title, sizeof(page_->title));
    } else if (begins(tag, "<itunes:image")) {
      attribute(tag, end, "href", page_->image, sizeof(page_->image));
    } else if (!page_->image[0] && w_.ends("</url>") && seek(w_.text, end, "<image>")) {
      tagText(seek(w_.text, end, "<image>"), end, "url", page_->image, sizeof(page_->image));
    }
    return true;
  }

  bool episode(const char* el, const char* end) {
    char url[300] = "", name[96] = "", when[40] = "", time[20] = "", note[20] = "";
    const char* media = seek(el, end, "<enclosure");
    if (media) {
      attribute(media, end, "url", url, sizeof(url));
    } else {
      // Atom: a link that says it is what the entry carries.
      for (const char* l = el; (l = seek(l, end, "<link")) != nullptr; ++l) {
        char rel[16] = "";
        if (attribute(l, end, "rel", rel, sizeof(rel)) && strcmp(rel, "enclosure") == 0) {
          attribute(l, end, "href", url, sizeof(url));
          break;
        }
      }
    }
    if (!begins(url, "http://") && !begins(url, "https://")) return true;
    tagText(el, end, "title", name, sizeof(name));
    if (!name[0]) nameOf(url, name, sizeof(name));
    // "Tue, 07 Oct 2026 08:00:00 GMT": the day, the month and the year.
    if (tagText(el, end, "pubDate", when, sizeof(when)) && strlen(when) >= 16 && when[3] == ',') {
      snprintf(note, sizeof(note), "%.11s", when + 5);
    } else if (tagText(el, end, "published", when, sizeof(when)) || tagText(el, end, "updated", when, sizeof(when))) {
      snprintf(note, sizeof(note), "%.10s", when);
    }
    tagText(el, end, "itunes:duration", time, sizeof(time));
    return page_->add('a', name, url, "", note, secondsOf(time));
  }

  // ---- a playlist: M3U, one address a line with its title before it, or PLS, File1= Title1=.
  bool listChar(char c) {
    if (c != '\n') {
      if (c != '\r') w_.put(c);
      return true;
    }
    const bool room = line();
    w_.clear();
    return room;
  }

  bool line() {
    char* t = w_.text;
    if (head_++ == 0 && static_cast<uint8_t>(t[0]) == 0xEF) t += 3;
    while (*t == ' ' || *t == '\t') ++t;
    size_t n = strlen(t);
    while (n > 0 && (t[n - 1] == ' ' || t[n - 1] == '\t')) t[--n] = '\0';
    if (!n) return true;
    // A line of a list never begins so: this is a page of a site, given where a list was asked
    // (the page of an error, a login). Nothing of it is a channel or a track.
    if (t[0] == '<') {
      markup_ = true;
      return false;
    }
    if (begins(t, "[playlist]")) {
      pls_ = true;
      return true;
    }
    if (pls_) {
      const char* eq = strchr(t, '=');
      if (!eq) return true;
      if (begins(t, "File")) {
        const bool room = pending_[0] ? emitPending("") : true;
        if (room && !resolve(base_, eq + 1, pending_, sizeof(pending_))) pending_[0] = '\0';
        return room;
      }
      if (begins(t, "Title") && pending_[0]) return emitPending(eq + 1);
      return true;
    }
    // The pieces of a stream (HLS), not a list of things to listen to: the address itself plays.
    if (begins(t, "#EXT-X-")) {
      kind_ = Kind::Audio;
      return false;
    }
    if (begins(t, "#EXTINF:")) {
      // The name comes after the first comma that is not inside what a channel says of itself.
      const char* comma = nullptr;
      bool quoted = false;
      for (const char* p = t; *p && !comma; ++p) {
        if (*p == '"') quoted = !quoted;
        else if (*p == ',' && !quoted) comma = p;
      }
      const char* stop = comma ? comma : t + n;
      extSeconds_ = t[8] == '-' ? 0 : static_cast<uint32_t>(strtoul(t + 8, nullptr, 10));
      copyText(extinf_, sizeof(extinf_), comma ? comma + 1 : "", comma ? strlen(comma + 1) : 0);
      // A channel of television says its picture and its group: a list of them is not a playlist.
      logo_[0] = group_[0] = '\0';
      if (!attribute(t, stop, "tvg-logo", logo_, sizeof(logo_))) attribute(t, stop, "logo", logo_, sizeof(logo_));
      if (strlen(logo_) + 1 >= sizeof(logo_)) logo_[0] = '\0';   // cut: half an address shows nothing
      if (attribute(t, stop, "group-title", group_, sizeof(group_)) || logo_[0] || seek(t, stop, " tvg-")) {
        iptv_ = true;
        if (kind_ == Kind::List) kind_ = Kind::Iptv;
      }
      return true;
    }
    // A comment, or the path of a file on the disk of who wrote the list.
    if (t[0] == '#' || strchr(t, '\\') || (t[1] == ':' && t[2] != '/')) return true;
    char url[300];
    if (!resolve(base_, t, url, sizeof(url))) return true;
    char name[96];
    if (extinf_[0]) copyText(name, sizeof(name), extinf_, strlen(extinf_));
    else nameOf(url, name, sizeof(name));
    const uint32_t seconds = extSeconds_;
    extinf_[0] = '\0';
    extSeconds_ = 0;
    if (iptv_) return channel(name[0] ? name : url, url);
    const char kind = kindOf(url);
    return page_->add(kind == 'l' || kind == 'v' ? kind : 'a', name[0] ? name : url, url, "", "", seconds);
  }

  // A channel of a list of television: counted in its group, or given when it is one of those
  // asked. The first channel tells whether the list has groups at all.
  bool channel(const char* name, const char* url) {
    const char* f = filter_;
    if (grouped_ < 0) grouped_ = group_[0] ? 1 : 0;
    if (!f[0] && grouped_ && groups_) {
      for (size_t at = 0; at < groupLen_; at += strlen(groups_ + at + 2) + 3) {
        if (strcmp(groups_ + at + 2, group_) != 0) continue;
        if (static_cast<uint8_t>(++groups_[at]) == 0) ++groups_[at + 1];
        return true;
      }
      // A group not met yet; when the table is full its channels are found by their name.
      const size_t size = strlen(group_) + 3;
      if (groupLen_ + size <= groupCap_) {
        groups_[groupLen_] = 1;
        groups_[groupLen_ + 1] = 0;
        memcpy(groups_ + groupLen_ + 2, group_, size - 2);
        groupLen_ += size;
      }
      return true;
    }
    if (f[0] == 'g' && strcmp(f + 2, group_) != 0) return true;
    if (f[0] == 'q' && !seek(name, name + strlen(name), f + 2)) return true;
    return page_->add('c', name, url, "", group_, 0, logo_);
  }

  bool emitPending(const char* title) {
    char name[96];
    if (title[0]) copyText(name, sizeof(name), title, strlen(title));
    else nameOf(pending_, name, sizeof(name));
    const bool room = page_->add('a', name[0] ? name : pending_, pending_);
    if (room) pending_[0] = '\0';
    return room;
  }

  Kind kind_ = Kind::Auto;
  const char* base_ = "";
  Page* page_ = nullptr;
  Window w_;
  char ent_[10] = "";
  uint8_t entity_ = 0;
  const char* skipping_ = nullptr;
  char tail_[24] = "";
  bool items_ = false, pls_ = false, found_ = false, markup_ = false, alone_ = false;
  uint16_t head_ = 0;
  char extinf_[96] = "", pending_[300] = "";
  char name_[48] = "", control_[200] = "";
  char logo_[192] = "", group_[48] = "";
  uint32_t extSeconds_ = 0;
  bool iptv_ = false;
  int8_t grouped_ = -1;
  const char* filter_ = "";
  char* groups_ = nullptr;
  size_t groupCap_ = 0, groupLen_ = 0;
};

// The question to a media server: the entries of a folder, some at a time.
inline int browseBody(char* out, size_t cap, const char* id, uint32_t from, uint16_t count) {
  // The id goes in XML: its marks are written as XML wants them.
  char safe[420];
  size_t at = 0;
  for (const char* p = id; *p && at + 7 < sizeof(safe); ++p) {
    const char* word = *p == '&' ? "&amp;" : *p == '<' ? "&lt;" : *p == '>' ? "&gt;" : *p == '"' ? "&quot;" : nullptr;
    if (word) at += static_cast<size_t>(snprintf(safe + at, sizeof(safe) - at, "%s", word));
    else safe[at++] = *p;
  }
  safe[at] = '\0';
  return snprintf(out, cap,
                  "<?xml version=\"1.0\"?><s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\" "
                  "s:encodingStyle=\"http://schemas.xmlsoap.org/soap/encoding/\"><s:Body>"
                  "<u:Browse xmlns:u=\"urn:schemas-upnp-org:service:ContentDirectory:1\"><ObjectID>%s</ObjectID>"
                  "<BrowseFlag>BrowseDirectChildren</BrowseFlag><Filter>dc:title,dc:creator,upnp:artist,upnp:class,"
                  "upnp:albumArtURI,res,res@duration,res@protocolInfo,container@childCount</Filter>"
                  "<StartingIndex>%lu</StartingIndex><RequestedCount>%u</RequestedCount><SortCriteria></SortCriteria>"
                  "</u:Browse></s:Body></s:Envelope>",
                  safe, static_cast<unsigned long>(from), static_cast<unsigned>(count));
}

// The value of a header of a datagram, as "LOCATION: http://…" in the answer to a search.
inline bool headerOf(const char* text, const char* name, char* out, size_t cap) {
  const size_t n = strlen(name);
  for (const char* line = text; line && *line; line = strchr(line, '\n')) {
    if (*line == '\n') ++line;
    if (!begins(line, name) || line[n] != ':') continue;
    const char* v = line + n + 1;
    while (*v == ' ') ++v;
    copyText(out, cap, v, strcspn(v, "\r\n"));
    return out[0] != '\0';
  }
  return false;
}

constexpr const char* kBrowseAction = "\"urn:schemas-upnp-org:service:ContentDirectory:1#Browse\"";
constexpr const char* kMediaServer = "urn:schemas-upnp-org:device:MediaServer:1";

}  // namespace net
}  // namespace espwebmedia
