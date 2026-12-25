# Tinsel

Decorate a 3D Christmas tree with a friend, live, from anywhere. Make a tree, send the link, and you're both standing in the same snow.

## What you can do
- **Decorate anywhere**: 19 hanging ornaments, 14 yard pieces, 5 toppers. Put them on the tree, the snow or the cottage, in any colour, finish and size.
- **Draw lights and garlands**: press and drag across the tree and it turns so you can wrap all the way round. Five kinds of lights, four garlands, four blink patterns.
- **Hang photos and wishes** on the branches.
- **Make a snowman together**: click the snow three times to stack the balls (take turns!), then choose the hat, face, nose, arms and scarf.
- **Keep a tree for each friend**: **My trees** takes you home, where you can reopen any tree, change your name or start a new one.
- **Play in the snow**: throw snowballs (hit your friend's gnome and snow splats on their screen), pile it up, dig it out, dust the tree.
- **Share the moment**: count down and light the tree together, set off fireworks, call Santa, run the train, play carols, chat, and save a postcard.

## Controls
| | |
|---|---|
| Look around | drag; scroll or pinch to zoom; right-drag to pan |
| Place | pick from the tray, then click, or drag it out of the tray |
| Edit | click a decoration to recolour, resize, turn, duplicate or remove |
| Keys | `Ctrl+Z` / `Ctrl+Y` undo and redo, `Ctrl+D` duplicate, `Del` remove, `[` `]` size, `Q` `E` turn, `Esc` stop |

## Run it
No build step. Serve the folder with any static server, for example `npx serve .`

## How sharing works
The invite link carries a random secret after the `#`, which browsers don't send to the web server. The app derives an AES-GCM key from it and syncs encrypted updates through three free public MQTT relays (HiveMQ, Shiftr and EMQX).

- Anyone with the link can see and change that tree, so share it only with people you trust.
- The tree is saved in each visitor's browser, with an encrypted copy kept on two of the relays so a friend can open it while you're away. Public relays make no promise to keep that copy forever.
- Chat isn't saved.
- The relays can see that a connection was made (including its IP address) and when, but not names, messages, photos or the tree. Visitors never connect to each other directly, so they can't see each other's IP address.
- Everything received is checked against strict allow-lists and size limits before use, and floods are rate limited. `vercel.json` sets a Content Security Policy that blocks inline and third-party scripts.

## Contributing
Commit rules are in [CLAUDE.md](CLAUDE.md): all commits belong to Cephei18, with no AI attribution. Run `git config core.hooksPath .githooks` once per clone.

Uses [three.js](https://threejs.org) and [MQTT.js](https://github.com/mqttjs/MQTT.js), both MIT licensed (see `vendor/`).
