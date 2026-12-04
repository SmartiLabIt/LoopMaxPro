# EspWebMedia: versions

What each version fixes and adds. The newest on top. Written in English: the notes are
shown as they are, in the console and on the server.

## 1.1.1 (2026-12-04)

- Spotify: when Spotify refuses, the page says why instead of "The reading failed": the account that made the app at developer.spotify.com has no Premium (with what to do), or the account that logged in is not among the users of the app (User Management)
- Spotify: the steps to connect it say to make the app with the account that has Premium

## 1.1.0 (2026-12-03)

- Free and open: the module is public and complete, with TV, media player and radio, and takes the place of EspRadio. At its first start it takes the favourite stations a board had with EspRadio
- The board it suggests is the ESP32-S3 N16R8, with 8 MB of PSRAM: 300 favourite stations and 100 addresses of the player

## 1.0.3 (2026-10-18)

- The names of its commands and settings, in English and Italian, travel with the console to a server; the phrases it has in common with EspRadio are kept once, with the same keys
- Forgetting the login to Spotify is a delicate command: it is never offered to a home system or a voice assistant
- The settings tell their unit, and which ones are technical

## 1.0.2 (2026-10-14)

- The device tells how many favourite stations and addresses it keeps, and whether the login to Spotify is made, to Home Assistant and to the server
- The commands say what they are: the pass for Spotify is marked as something to keep, the searches in the network of the house as something not to offer lightly

## 1.0.1 (2026-10-10)

- TV: sound and pictures stay together on Chrome. Chrome plays live streams in pieces (HLS) with a player of its own since 2025, and the page was leaving the channels to it; they are played by hls.js again, in its full version, that also plays the channels with the sound apart from the pictures. The browser's own player remains the second try
- TV: a channel is proved down to one piece of its video, not only to its list. Many channels that are off still answer with their list: they were shown as on. Where the browser has no player of its own for these streams, a channel a page is not let to read is shown as off
- TV: more ready lists. Samsung TV Plus Italy (190 channels), every country from iptv-org and from Free-TV (the list opens on its countries), and eleven more themes: series, entertainment, animation, science, culture, cooking, travel, lifestyle, comedy, classics, weather
- TV: a channel whose address has no ending, reached through another address, is asked what it is before it is played
- Radio: from the remote console only the stations a browser can play there (https) are listed
- Spotify: beside the login, a key opens the steps to connect it, one by one

## 1.0.0 (2026-10-09)

- First version: a television, a media player and a web radio in the page of the device. Sound and pictures come out of the phone or PC that looks at the page
- Radio: everything EspRadio has, and ten memory keys, a scan of the favourites only beside the scan of the list in sight, more favourites kept by the device
- Eleven looks, each with a shape of its own: car stereo, amplifier, neon sign, a silver hi-fi with the dial of its tuner, a vintage radio with its magic eye and two knobs, a boombox with speakers and a cassette, a minimal player, a jukebox, a clock radio, a cassette player, the spectrum alone. A few colours that suit each look, or any other with a slider
- Media player, a new tab: a deck with a record that turns, the time with a bar to move along a track, back 15 and forward 30 seconds, random order, repeat, speed
- Home servers: the media servers (DLNA) of the network are found by the device, a NAS, a PC, a router with a disk; their folders are browsed a page at a time and the tracks are played from the server
- Podcasts: search by name, keep the ones you like on the device, the episodes with date and length; a long episode starts again from where you left it
- Addresses: a folder of a web server, an .m3u or .pls playlist, a feed, a file or a stream, kept on the device; the device tells by itself what an address is
- SoundCloud: the link of a track, a set or an artist plays in its own player inside the deck, commanded by the keys of the deck
- Spotify: a remote control for your Spotify Premium, which plays on the phone, the PC or a speaker. Devices, playlists, search, play, pause, next, position, volume. It needs a Client ID of yours, written in the settings; the device keeps the login
- TV, a new tab: a screen with the keys of a remote. Lists of channels (IPTV, TVHeadend) with groups and search; IP cameras and ESP32-CAM, pictures that refresh, pages of YouTube or Windy, HLS or MP4 streams of a converter, all the cameras together in a mosaic; the videos of the media servers of the house and of web folders; the videos of the phone or PC
- TV, ready lists: lists of channels kept by others on the web open with a tap and are kept with the star. Italy by iptv-org and by Free-TV, and iptv-org by theme: news, movies, music, sports, kids, documentaries
- TV, channels on and off: the page proves the channels of the group you open. A green dot for the ones on; the ones off are hidden, also from the zapping, until you ask for them; a hollow dot for the ones that cannot be proved. The proof is good for some hours and can be turned off in the settings
- Cameras and streams: the device looks once at what an address is and keeps it as that. What a page cannot show is told when it is added: an address that is not http, one that wants a name and a password, a page that refuses to be shown inside another
- A list of channels whose address answers with an error, or with a page of a site, is told as not there: its lines are not read as channels
- Classic ESP32: the radio and the memory are tuned for this board, as for the other modules that use the server
- Streams the browser does not play by itself (HLS where missing, MPEG-TS) are played with a player downloaded from the Internet only when needed
- This device: the files or a folder of the phone or PC, also from a network disk the PC is connected to
- One sound at a time: the player stops the radio and the radio stops the player; equalizer, spectrum, volume, sleep timer and the keys of the lock screen work for both
- A device that had EspRadio keeps its favourites
