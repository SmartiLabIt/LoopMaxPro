<p align="center"><a href="../../../README.md"><img src="../../../docs/assets/img/logo.webp" alt="LoopMaxPro" height="44"></a>&nbsp;&nbsp;&nbsp;<img src="../../../docs/assets/t/espwebmedia.svg" alt="EspWebMedia" height="50"></p>

<p align="center"><img src="docs/mascot.webp" alt="The mascot of EspWebMedia" width="300"></p>

<p align="center"><em>TV, media player and web radio in the page of the device: the browser plays, the board keeps what is yours.</em><br>
A free module for <a href="../../../README.md">LoopMaxPro</a></p>

<p align="center">
<a href="../../../README.md">Home</a> &nbsp;·&nbsp;
<a href="../../../docs/README.md">Documentation</a> &nbsp;·&nbsp;
<a href="../../../README.md#modules">All modules</a> &nbsp;·&nbsp;
<a href="CHANGES.md">Versions</a> &nbsp;·&nbsp;
<a href="https://smartilab.it/firmware/">Web flasher</a>
</p>

---

<h2 id="overview"><img src="../../../docs/assets/h/overview.svg" alt="Overview" height="24"></h2>

<p align="center">
<img src="docs/how-it-works.svg" alt="How EspWebMedia works: the browser of a phone or PC plays radio, music and TV from the web and from the network of the house; the board serves the page, keeps favourites and addresses and finds the media servers of the house; sound and pictures never pass through the board" width="900">
</p>

EspWebMedia puts everything there is to watch and to listen to in the web console of a
LoopMaxPro board, in three tabs:

- **Radio**: thousands of stations looked for in three public directories at once, eleven looks,
  an equalizer with ten bands and a spectrum, favourites with categories, ten memories, scan and
  sleep timer.
- **Media player**: the music of the media servers of the house (NAS, PC, router), the folders of
  a web server, podcasts, playlists, SoundCloud, the files of the phone or of the PC, and a remote
  control for Spotify.
- **TV**: lists of channels (IPTV, TVHeadend), cameras, webcams, the videos of the house.

Sound and pictures come out of the phone or of the PC that shows the page, never through the
board. The board serves the page, keeps what must be the same from every phone and PC (the
favourite stations, the addresses of the player, the login to Spotify) and reads for the page
what a page cannot ask a network: the media servers of the house and their folders.

It needs no parts and no wiring: a board of the ESP32 family with LoopMaxPro is enough. No cloud
and no account: it works on the home network.

| Where | What lives there |
|-------|------------------|
| The browser | Sound and pictures, the equalizer, the spectrum, the search in the directories, the volume, the look, the last stations listened to |
| The board | The page itself, the favourites (`/espwebmedia/favs.jsonl`), the addresses of the player (`/espwebmedia/places.jsonl`), the login to Spotify (`/espwebmedia/spot.txt`), the settings |

A board that had the radio of EspRadio, the module this one replaces, keeps its favourite
stations: EspWebMedia takes them at its first start.

<p align="center">
<img src="docs/console.webp" alt="The EspWebMedia page in the web console: the radio with its display, controls, favourite stations and equalizer" width="820"><br>
<em>The page of the module in the web console.</em>
</p>

<h2 id="features"><img src="../../../docs/assets/h/features.svg" alt="Features" height="24"></h2>

**Radio**

- **Eleven looks**, each with its shape and colours, changed with a key.
- **Three directories asked together**: [Radio Browser](https://www.radio-browser.info),
  [SomaFM](https://somafm.com) and [laut.fm](https://laut.fm), with one search box for names,
  genres and countries, and five orders.
- **Equalizer with ten bands**, presets, a spectrum and two level meters.
- **Favourites kept by the board**, the same from every phone and PC, with categories of your
  own, ten memories, export to a file and import from it, stations of yours by their address.
- **The keys of a radio**: before and next, scan of the list or of the favourites only, sleep
  timer, mute; the buttons of the lock screen and of the headphones command it.

**Media player**

- **The media servers of the house** (UPnP/DLNA: NAS, PC, router), found by the board and read
  folder by folder.
- **Web folders, podcasts, playlists**, kept as addresses by the board; podcasts looked for on
  Apple Podcasts and fyyd.
- **SoundCloud**, from a link, in its own player.
- **The files of the phone or of the PC**, played by the browser without leaving it.
- **Spotify as a remote control**: what plays, play and pause, next, the volume of the device
  where Spotify is on. It needs Spotify Premium and an app of your own on
  developer.spotify.com (see below).

**TV**

- **Lists of channels**: ready lists (iptv-org, Free-TV, Samsung TV Plus and more), a list of
  yours (M3U), TVHeadend; each channel is tried before it is shown as on.
- **Cameras and webcams**: a picture that is read again every few seconds, or a stream.
- **The videos of the house**, from the media servers or a web folder.

<h2 id="hardware"><img src="../../../docs/assets/h/hardware.svg" alt="Hardware" height="24"></h2>

| | |
|---|---|
| Boards | ESP32 family with ESP-IDF: ESP32-S3 N16R8 (the suggested one, environment `esp32s3_n16r8_idf`), ESP32-S3 N8R2, ESP32, ESP32-C6, Heltec WiFi LoRa 32 V3. Not the ESP32-C3: its memory is not enough for TV, media player and radio |
| Parts | None |
| Pins | None |
| With other modules | Not together with [ExpNet](../expnet/README.md): the two pages are more than a device carries, and the build refuses the pair |

How much a board keeps depends on its memory:

| Environment | Favourites | Addresses of the player | Media servers in a search |
|-------------|-----------:|------------------------:|--------------------------:|
| `esp32s3_n16r8_idf`, `esp32s3_n8_idf` | 300 | 100 | 12 |
| `esp32dev_idf`, `esp32c6_n16`, `heltec_v3_idf` | 120 | 60 | 8 |

The boards are described in [Boards](../../../docs/boards.md).

<h2 id="build-and-flash"><img src="../../../docs/assets/h/build-and-flash.svg" alt="Build and flash" height="24"></h2>

**Without a build:** the [web flasher](https://smartilab.it/firmware/) of SmartiLab installs a
ready firmware from the browser: choose the firmware and a compatible board. The rest of this
section is for who builds it with PlatformIO.

The module is built with ESP-IDF. Name it in the `LMP_MODULES` variable of the shell and build the
environment of your board:

```
LMP_MODULES=espwebmedia pio run -e esp32s3_n16r8_idf -t upload              # Linux, macOS
$env:LMP_MODULES = "espwebmedia"; pio run -e esp32s3_n16r8_idf -t upload    # Windows PowerShell
```

Or add an environment of your own to `platformio.ini`, on top of the one of your board. The
settings of ESP-IDF are the ones of the board, so the environment names them:

```ini
[env:espwebmedia_s3]
extends = env:esp32s3_n16r8_idf
board_build.cmake_extra_args = -DSDKCONFIG_DEFAULTS=sdkconfig.defaults;boards/sdkconfig.esp32s3_n16r8_idf
custom_lmp_modules = espwebmedia
```

On the ESP32 family the console travels inside the firmware: one upload is all. A new board
starts as the access point `LoopMax-XXXX` (password `loopmaxap`) with the console on
`http://192.168.4.1`. More in [Build and flash](../../../docs/build.md).

<h2 id="using-it"><img src="../../../docs/assets/h/using-it.svg" alt="Using it" height="24"></h2>

The module has five tabs in the console:

| Tab | What it has |
|-----|-------------|
| Radio | The radio: head unit, equalizer, stations |
| Media player | The media servers of the house, the kept addresses, the files of this device, Spotify |
| TV | Channel lists, cameras, videos |
| Settings | The settings below |
| Info | Version, commands and document of the module |

The player and the TV work at home, from the page of the device: the remote console, which comes
by https, cannot reach the sources of the house. Spotify works from both.

### Settings

| Setting | Values | Default | Meaning |
|---------|--------|---------|---------|
| `cats` | text, up to 159 characters | empty | The categories of the favourites, in their order, a comma between them |
| `country` | two letters, as `IT` | empty | The country the search of the radio starts from. Empty: the one of the browser |
| `scanSec` | 3 to 60 | 8 | Seconds on each station while scanning |
| `camSec` | 1 to 60 | 5 | Seconds between two pictures of a camera |
| `tvLive` | true, false | true | The channels of a list are tried by themselves when the list opens |
| `tvLiveH` | 1 to 72 | 12 | Hours a tried channel is trusted before it is tried again |
| `spotifyId` | text, up to 47 characters | empty | The Client ID of your app at developer.spotify.com |
| `spotifyBack` | an https address, up to 99 characters | `https://smartilab.it/espwebmedia/spotify.html` | The page the login to Spotify passes through |

### Spotify

Spotify gives a login only to a page in https, and the page of a device in a house comes by
http. The login goes through a static page, [server/spotify.html](server/spotify.html): it sends
you to Spotify, takes what Spotify gives, and hands it back to the page of the device after the
`#` of the address, the part no server receives. The page keeps nothing and receives nothing:
what it does happens in your browser.

1. Make an app at [developer.spotify.com](https://developer.spotify.com/dashboard), with the
   Web API.
2. As its Redirect URI write the address of the page: by default
   `https://smartilab.it/espwebmedia/spotify.html`. To use a page of your own, put
   `server/spotify.html` on any site in https and write its address both there and in the
   setting `spotifyBack`.
3. Write the Client ID of the app in the setting `spotifyId`, then press the Spotify key in the
   media player.

### Commands

The target is `mod.espwebmedia`. The page uses these commands; they are also there for the serial
console, the HTTP API and MQTT.

| Command | Arguments | What it does |
|---------|-----------|--------------|
| `favs` | `from` (optional) | The favourite stations, a page at a time |
| `fav.set` | `id`, and optional `name`, `url`, `cat`, `logo`, `info` | A favourite station, new or changed |
| `fav.remove` | `id` | Forgets a favourite station |
| `cat.rename` | `from`, `to` | Gives the favourites of a category another one; an empty `to` leaves them without category |
| `places` | `from` (optional) | The addresses kept for the player, a page at a time |
| `place.set` | `id`, `name`, `url`, `kind` | An address for the player, new or changed: a podcast, a folder, a playlist |
| `place.remove` | `id` | Forgets an address of the player |
| `net.find` | | Looks for the media servers of the network |
| `net.open` | `url`, `kind`, `id`, `from` | Reads a folder of a media server, a folder on the web, a podcast, a playlist |
| `net.at` | `url` | The address `net.open` asks when it is given none |
| `net.result` | | What the last search or reading found |
| `spot.set` | | Keeps the login to Spotify made on its page |
| `spot.out` | | Forgets the login to Spotify |
| `spot.token` | | A pass for Spotify, good for some minutes at least |

```
cmd mod.espwebmedia fav.set id=myradio name="My radio" url=https://example.org/stream.mp3 cat=Rock
cmd mod.espwebmedia favs
cmd mod.espwebmedia net.find
```

The serial console is described in [Serial console](../../../docs/serial-console.md), the routes
in [HTTP API](../../../docs/http-api.md).

### What it asks the network of the house

Only when the page asks, and only questions that read: the search of the media servers (SSDP,
`MediaServer:1`), their description, the list of a folder (`Browse`), a `GET` of the addresses
you wrote, and to Spotify a pass of one hour. No passwords tried, nothing written, no search of
ports or of other devices.

### Good to know

- The shared folders of Windows (SMB) cannot be read by a page nor by the board: use the media
  server of the PC or of the NAS, or open the files from the PC that has that disk.
- Spotify is a remote control: the sound comes out of the device where Spotify is on.
- SoundCloud plays from a link, without search and without the equalizer.
- RTSP plays in no browser: it must be turned into HLS or MP4 (go2rtc, MediaMTX). MPEG-TS
  (TVHeadend with the `pass` profile) plays with a player loaded from the Internet when the
  source lets pages read it (CORS). MKV and HEVC depend on the browser.
- A camera that wants user and password in its address cannot be shown: browsers do not allow
  it.
- The equalizer and the spectrum work on the stations that let a page read their sound (CORS);
  the others play all the same, straight to the speakers.
- With MQTT on and a broker set, the device shows in Home Assistant how many favourite stations
  and addresses it keeps, and whether the login to Spotify is made.

### Try it without a NAS

```
python src/modules/espwebmedia/tools/fake_media.py
```

On a PC in the network of the board: the player finds a test media server among the servers of
the house; the addresses to add by hand (a folder, a playlist, a podcast, a channel list, two
cameras) are printed at the start.
