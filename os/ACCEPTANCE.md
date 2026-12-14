# Acceptance checklist

Work through these on the PC once the VM runs the full system (`wos-vm`; see [README.md](README.md)). They're the 12 checks from design §11, word for word.

- [ ] **1.** New VM to shell via the documented steps and one install command; opening the VM asks for its encryption password.
- [ ] **2.** After a reboot, the VM lands in the shell with no sign-in prompt.
- [ ] **3.** On Home, Win hold opens the dial. Ctrl+Win returns Home from a web page and from Konsole. Win+S shows the music overlay over Konsole without hiding it.
- [ ] **4.** School's LMS pane, Design's GitHub tab and the Work email pane show the real sites. Signing in to one Workspace doesn't sign in another, and sign-ins survive a reboot.
- [ ] **5.** Text copied in Windows pastes into a web pane and into Konsole, and the reverse works too. Windows files open from `~/Windows`.
- [ ] **6.** Discord, Steam and Chrome launch from Personal's app field, and any app launches from Alt+Space.
- [ ] **7.** During a School Lock In, Discord's window disappears, can't be launched, and can't be reached with Alt+Tab; Konsole still works. It comes back when the lock ends.
- [ ] **8.** Win+Ctrl+scroll changes the real volume.
- [ ] **9.** With three Workspaces opened and left for 10 minutes, the background ones sleep and come back signed in, except the Work email pane, which stays awake.
- [ ] **10.** A deliberately broken update is undone by picking the previous version at boot.
- [ ] **11.** The music overlay, opened over a web pane, leaves the rest of the page clickable.
- [ ] **12.** Best effort: a Discord voice call and a meeting in a pane, with mic and camera. Anything that fails is written down.

## Also check

These aren't in §11, but the final review asked for them on real hardware:

- [ ] **A.** Resize the VMware window (or toggle full screen). The shell, its web panes and the music overlay follow the new size with nothing cut off.
- [ ] **B.** Press Alt+F4 on the shell. It comes back within a few seconds. After three closes inside a minute it stays down and a notice says how to open a terminal.
- [ ] **C.** In a web pane, right-click a link, an image and some selected text: each gets a menu with the expected items.
- [ ] **D.** Export a note as PDF from the note editor. It lands in `~/Downloads`.

The music overlay's stay-on-top is checked by items 3 and 11, not by its KWin rule: the overlay is an unmanaged window, so KWin rules don't apply to it.

## Known gap

Win+Ctrl+scroll over a native app may also zoom that app: the keys daemon reads the keys but can't stop the app from seeing them too.

## Useful commands

- `wos-update`: pulls the branch, rebuilds and restarts the shell.
- `journalctl --user -u wos-shell -b`: the shell's log since this boot. Paste the end of it with anything that failed.
- `sudo nixos-rebuild switch --rollback`: back to the previous version without rebooting.

## Report back

Copy this into the chat, fill it in, and say what you saw for anything that isn't a pass.

```
Acceptance, <date>
1  New VM to shell:            pass / fail / skipped:
2  Lands in the shell:         pass / fail / skipped:
3  Dial, Ctrl+Win, Win+S:      pass / fail / skipped:
4  Real sites, separate sign-ins, survive reboot: pass / fail / skipped:
5  Clipboard both ways, ~/Windows: pass / fail / skipped:
6  Discord, Steam, Chrome, Alt+Space: pass / fail / skipped:
7  Lock In hides Discord:      pass / fail / skipped:
8  Win+Ctrl+scroll volume:     pass / fail / skipped:
9  Sleep and wake signed in:   pass / fail / skipped:
10 Broken update undone at boot: pass / fail / skipped:
11 Overlay leaves page clickable: pass / fail / skipped:
12 Calls (best effort):        what worked, what didn't:
A  Window resize:              pass / fail / skipped:
B  Alt+F4 brings it back:      pass / fail / skipped:
C  Right-click menus:          pass / fail / skipped:
D  PDF export:                 pass / fail / skipped:
Anything else:
```
