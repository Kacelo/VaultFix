# FaultFx — Operator's Manual

**Who this is for:** the person running FaultFx day to day — registering customers,
setting up their buildings, printing QR codes and getting call-outs to electricians.

You do not need to be technical to follow this. Where a step genuinely requires a
developer, it says so plainly and tells you exactly what to ask for.

Read Parts 1–6 once, in order, before you set up your first customer. After that,
treat the rest as reference.

---

## The shape of the system

FaultFx has three kinds of account:

| Account | What it is | What it can do |
|---|---|---|
| **Client** | A building owner, a facilities manager, an office worker, a homeowner | Report faults, see their own and their colleagues' reports, assign an electrician to their own faults, sign receipts |
| **Electrician** | A tradesperson taking call-outs | Submit NTA certification, accept and progress jobs, issue certificates and receipts |
| **Administrator** | You, operating the platform | Everything above, plus: register customers, create rooms, print QR codes, verify electricians, assign any fault to any electrician |

Around those sit two further ideas:

- **An organisation** is a customer whose buildings you maintain — FNB Namibia, a
  school, a shopping centre. Registering one is what lets their staff see each
  other's fault reports instead of each report being private to whoever logged it.
- **A room** (the system calls it a *location*) is a building plus a room — "Block A",
  "Classroom 5". Every QR code you print is tied to one room.

A fault reported in a room belongs to whoever owns that room. That is deliberate: if a
visitor scans the code in an FNB stairwell and reports a dead socket, the report is
FNB's, even though the visitor has no account and no connection to FNB.

---

## Part 0 — One-time setup (needs a developer, once)

Do this once, before anyone signs up. If your site is already live and people are
signing in, it is already done.

Ask your developer to confirm all four:

1. **The Supabase project is on a paid plan and pointed at the live site.** The free
   tier pauses projects that go quiet, which takes the whole system down without
   warning.
2. **Redirect URLs include your live domain.** In Supabase, under *Authentication →
   URL Configuration*, the site URL and the redirect list must include
   `https://yourdomain.com/auth/callback`. If this is wrong, Google sign-in and email
   confirmation links both fail with "That sign-in link is incomplete or has already
   been used."
3. **Decide whether new accounts must confirm their email.** In Supabase, under
   *Authentication → Providers → Email*, "Confirm email" can be on or off.
   - **On** — a new person sees a "Check your email" screen and must click a link
     before they can sign in. Safer; slower.
   - **Off** — a new person lands straight on their dashboard.

   Either works. Just know which one you chose, because it changes what you tell
   people to expect.
4. **Google sign-in is configured** if you want the "Continue with Google" button to
   work. Without it, that button fails and everyone must use email and password.
5. **Email sending is configured.** FaultFx sends two kinds of mail, and they travel
   by different routes:
   - **Password resets** come from Supabase itself. They work as soon as item 2 is
     right; there is nothing else to set up.
   - **Job notifications** — telling an electrician they have a call-out — go
     through Resend, which needs two environment variables on Vercel:
     `RESEND_API_KEY` (from resend.com) and `EMAIL_FROM`, e.g.
     `FaultFx <noreply@yourdomain.com>`.

   **The domain in `EMAIL_FROM` must be verified in Resend.** Until it is, Resend
   delivers only to the address that owns the Resend account, so your electricians
   will receive nothing. If `RESEND_API_KEY` is not set at all, FaultFx writes the
   message to the logs and carries on — nothing breaks, but nobody is told.

---

## Part 1 — Creating an account

This is the same for you, for your customers' staff, and for electricians.

1. Go to the site and click **Get Started** (top right), or go to `/register`.
2. Choose **🏠 Client** or **🔧 Electrician**. Choose carefully — **this cannot be
   changed from inside the app afterwards.** Changing it later needs a developer.
3. Fill in:
   - **Full name**
   - **Email address** — this is the login, and it is how you add someone to an
     organisation later. Use a real, working address.
   - **Phone number** — optional, but worth having
   - **Password** — minimum 8 characters
4. Click **Continue →**.
5. **Electricians only:** a second step asks for a **Specialisation** (residential,
   commercial, industrial, solar, fault finding, or COC) and a **Service area**
   (the town they work in). Neither asks for an NTA number — that comes later, and
   on purpose: an electrician can create a profile and look around before being
   certified.
6. Review the summary and click **Create Account**.
7. If email confirmation is switched on, a "📬 Check your email" screen appears.
   The link in that email must be clicked before the account works.

To sign in afterwards: **Log in** (top right), or `/login`.

### If someone forgets their password

1. On the sign-in page, click **Forgot password?**
2. Enter the email address and click **Send reset link**.
3. The screen says to check your email. It says that whether or not an account
   exists for the address — deliberately, so nobody can use the form to discover
   who has an account.
4. The emailed link opens **Choose a new password**. Type it twice and click
   **Save new password**. They are signed in straight away.

The link expires after a short while and works only once. If it has gone stale,
request another.

---

## Part 2 — Becoming an administrator

**You cannot make yourself an administrator from inside FaultFx, and neither can
anyone else.** This is not a missing feature; it is a safety measure. If the app
could create administrators, then any flaw that let someone reach that button would
hand them the whole platform.

So, once only:

1. Create your own account exactly as in Part 1, as a **Client**.
2. Ask your developer to run the promotion command for your email address:

   ```
   pnpm make-admin you@yourcompany.com
   ```

3. Refresh the page. You are now an administrator — no need to sign out and back in.

The same command with `--demote` on the end takes the role away again.

Keep the number of administrators small. An administrator can see every fault, every
job and every customer on the platform.

**How to tell it worked:** your dashboard heading still says your name, but the
panels change. You should now see **Awaiting verification**, **Unassigned faults**,
**Active jobs** and **Organisations** across the top, and a **Customers** panel below.
If you still see "Open faults / Jobs in progress / Receipts to sign", you are looking
at a client dashboard — which usually means you are signed in with a different
email address than the one that was promoted. Check which account you are using
before asking for the command to be run again.

---

## Part 3 — Registering a customer

A customer is only useful once their rooms exist, which is why you register them
rather than letting them sign themselves up.

1. From your dashboard, open **Add organisation or rooms** (in the Customers panel),
   or go to `/admin/qr-codes`.
2. At the top, in the **Organisations** box, fill in:
   - **Organisation name** — their real trading name, e.g. `FNB Namibia`. This is
     what their staff will see, and it becomes their web address, so spell it
     properly the first time.
   - **Owner's email** — optional. Leave it blank to own the organisation yourself
     and hand it over later.
3. Click **Add organisation**.

**About the owner's email:** the person must already have a FaultFx account. If they
do not, you will see *"No FaultFx account uses that email address. Ask them to sign
up first."* Either ask them to sign up and try again, or leave the field blank, create
it now, and add them as owner later (Part 6).

Whoever ends up as **owner** can add and remove their own colleagues without coming
back to you. That is usually what you want.

---

## Part 4 — Adding buildings and rooms

Still on `/admin/qr-codes`, in the **Add a Location** box on the left:

1. **Building / Block** — e.g. `Block A`, `Main Branch`, `Warehouse 2`
2. **Room / Department** — e.g. `Classroom 5`, `Reception`, `Server Room`
3. **Description** — optional, but use it. `Second floor, east wing` is what stops
   an electrician phoning to ask where the room is.
4. **Belongs to** — **this is the important one.** Pick the customer from the list.

   - Pick an organisation, and the room shows up in that customer's reporting
     dropdown, and faults there are attributed to them.
   - Leave it on **"No organisation — QR scan only"**, and the room is invisible to
     everyone. The only way to report a fault there is to physically scan the sticker
     on the wall.

   An unowned room is almost never what you want. If you create rooms before you
   create the customer, you will end up with rooms nobody can find.

5. Click **+ Add Location**.

Repeat for every room you are putting a sticker in. Each one gets its own QR code.

**Naming consistently matters more than it looks.** The building and room are what
appear in the dropdown, on the printed sticker and on every fault report. Decide
early whether you write `Block A` or `Block-A`, and stick to it.

**Deleting a room:** the **✕** button next to it. A room that already has fault
reports against it cannot be deleted — the system will tell you so. This is
protecting the history of those reports, not malfunctioning.

---

## Part 5 — Printing QR codes

The QR code is the whole point of the sticker on the wall: anyone can scan it and
report a fault in that room, with no account and no app.

1. Before generating anything, check the **Base URL** box. It must be your live
   address (`https://yourdomain.com`), not `localhost`. A code generated with the
   wrong address prints a link that goes nowhere, and you will not find out until
   someone in a building tries to use it.
2. Find the room in the list and click **Generate QR**.
3. The code appears on the right. Check the room name underneath it is the one you
   meant.
4. Click **⬇ Download PNG**. The file is named after the room.
5. Print it.

**Printing and placement:**
- At least **5 × 5 cm**. Smaller than that and phones struggle.
- **Laminate** anything going outdoors, in a workshop, or anywhere damp.
- Mount at **eye level, near the door** of each room.
- Add a line of text underneath: **"Scan to Report an Electrical Fault"**. A bare
  square on a wall does not tell anyone what it is for.

**Test one before you print fifty.** Scan it with your own phone. You should land on
a page reading "QR SCANNED ✓" with the correct building and room, and a button
saying **⚡ Report Fault for This Location**.

---

## Part 6 — Adding people to an organisation

This is done by the organisation's **owner or manager** from their own dashboard —
not from the admin screen.

1. Sign in as the owner or manager.
2. On the dashboard, find the **Organisations** panel.
3. Click **People** next to the organisation.
4. The existing members appear, each with their role.
5. In the box at the bottom, type the colleague's email address and click **Add**.

**The person must already have a FaultFx account.** FaultFx does not send invitations
and does not create accounts for people. If they have not signed up you will see
*"No FaultFx account uses that email address. Ask them to sign up first."* The
practical order is: tell them to register (Part 1), then add them.

**Roles inside an organisation:**

| Role | Can |
|---|---|
| **Owner** | Everything, including making other owners |
| **Manager** | Add and remove members, but cannot create another owner |
| **Member** | See the organisation's faults and report new ones |

New people are added as **Member**. That is the right default for most staff.

**Removing someone:** the **Remove** button next to their name. The last remaining
owner cannot be removed — make someone else an owner first.

---

## Part 7 — Switching between personal and work

Anyone who belongs to an organisation gets a dropdown in the top bar, next to their
name. It shows either **Personal** or the organisation's name.

This switch decides what they see and what they are reporting against:

- **Personal** — their own faults only. A fault at their house.
- **An organisation** — that organisation's rooms in the reporting dropdown, and
  every fault their colleagues have logged.

Personal deliberately does not mix in work faults. If someone says "my reports have
disappeared", this switch is almost always the reason. Check it first.

People with no organisation never see the switch at all.

---

## Part 8 — Reporting a fault

There are exactly three ways, and which one applies depends on the person.

**By scanning the QR code** — no account needed. Scan, tap **⚡ Report Fault for This
Location**, describe the problem, submit. This is what you printed the stickers for,
and it is the route most building users will take.

**From the room dropdown** — signed in, switched to the organisation. Go to **Report
Fault** in the top bar, pick the room from **Location / Room**, describe it, submit.

**By address** — signed in, with no organisation. The form asks *"Where is the
fault?"* instead of showing a dropdown. Type the street address. This is the
homeowner case.

In all three:

- **Describe the fault in plain language.** "The lights in the classroom keep
  flickering and the plug near the whiteboard gives a small shock." Full sentences
  help; jargon does not.
- **The priority is set automatically** from the words used. Words like *smoke*,
  *shock*, *sparks*, *burning* or *no power* raise it to **🚨 Critical**; *tripped*,
  *breaker* or *flickering* raise it to **🔴 High**. The ranking appears as soon as
  there is enough text, and it can be overridden with the small dropdown beside it.
- **Your name is optional.** Leave it blank to report anonymously.
- **Write down the reference number.** After submitting, a reference like `VF-XXXXXX`
  appears. That is the real reference an electrician will search for.

> **Anonymous reports cannot be assigned to an electrician until someone with an
> account claims them.** A report with no reporter has nobody to send the receipt to.
> If you have anonymous reports stuck in the unassigned list, that is why.

---

## Part 9 — Assigning an electrician

**As an administrator:** your dashboard has a panel called **Faults with no
electrician assigned**. Each row has an **Assign** button.

**As a client:** your own fault reports have the same button, but you can only assign
electricians to faults you reported yourself.

Either way:

1. Click **Assign**. A dropdown appears reading **"Choose an electrician…"**
2. Pick someone. Each entry shows their name, service area and call-out fee, e.g.
   `J. Amutenya · Windhoek · N$450`.
3. Click **Confirm**.

**Confirm stays greyed out until you have actually chosen someone.** That is
deliberate — it stops a stray click sending an electrician to a job nobody picked.

**Only verified, available electricians appear in that list.** If it says *"No
verified, available electrician right now"*, one of two things is true: nobody has
passed verification yet, or everyone verified has switched themselves to busy. Check
your **Awaiting verification** queue first (Part 10).

Once assigned, the fault shows as `assigned` and the job appears under **Recent jobs**.

**The electrician is emailed automatically** the moment you confirm — with the
location, priority, reference number and the fault description. They still have to
open their dashboard to accept it, so the email is a prompt, not a handover.

---

## Part 10 — The electrician's side

### Verifying an electrician (your job)

Namibian law requires a certified electrician for this work, so FaultFx checks NTA
certification before anybody can book them.

The electrician does this themselves:

1. They go to their dashboard and see a **⚠ Verification incomplete** warning.
2. They click **Submit for verification**.
3. They enter their **NTA UID** (e.g. `NTA-2023-00412`) and, optionally, a **Wireman
   licence number**.
4. They click **Submit for verification**. Their status becomes **Awaiting review**.

Then it is yours:

1. Your dashboard shows a **Verification queue**, oldest first, with each
   electrician's name, email and submitted NTA UID.
2. **Check the number against the NTA's own records.** FaultFx does not verify
   anything automatically — it shows you what was typed in. Approving without
   checking means an uncertified person is legally working on a customer's building
   with your platform's blessing.
3. Approve or reject using the buttons on that row.

Until approved, an electrician **cannot be assigned call-outs and cannot mark
themselves available**. This is the single most common reason an electrician says
"no work is coming through".

If a verified electrician later changes their NTA number, they are automatically
withdrawn from call-outs until the new number is checked. That is intended.

### Going available

Once verified, the electrician opens **Get ready for call-outs** and clicks **Start
accepting call-outs**. Until they do, they are invisible in the directory and cannot
be assigned, even though they are verified.

### Working a job

Each job moves forward one step at a time, and **only the assigned electrician (or an
administrator) can move it**:

```
Pending  →  Accepted  →  In progress  →  Completed
   [Accept]    [Start work]   [Mark complete]
```

The matching button appears on the job row on their dashboard. The fault's own status
follows along automatically: it becomes *Assigned*, then *In progress*, then
*Resolved*.

Either side can **Cancel** at any point before completion. A cancelled job releases
the fault, and it becomes assignable again.

**Completed and cancelled are final.** Neither can be reopened. If work turns out to
be unfinished, the fault has to be reported again.

**The client is emailed** at each of those three forward steps — accepted, started,
completed — so they are not left refreshing a dashboard. Cancellations are not
emailed; tell the client yourself.

---

## Part 11 — Receipts and certificates

**Receipts** are issued by the electrician who did the work, under **Digital
Receipts**. Both sides sign them in the app — the client sees **Receipts to sign**
on their dashboard, and so does the electrician. A receipt is not settled until both
signatures are on it.

**Certificates** — Certificates of Compliance, wireman licences and NTA
verifications — live under **Certifications**. An electrician issues a COC with
**+ Generate COC**. Each certificate carries a reference that can be looked up.

---

## When something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| "No FaultFx account uses that email address" | You are adding someone who has not signed up | Ask them to register first, then add them |
| "No verified, available electrician right now" | Nobody is verified, or everyone verified is marked busy | Check your verification queue; ask electricians to go available |
| "Anonymous faults must be claimed by a client before assignment" | The fault was reported without an account | Someone with an account must claim it before it can be assigned |
| "This fault already has a job assigned" | Two people assigned it at once | Refresh the page; it is already handled |
| "Could not delete … Locations with existing fault reports cannot be removed" | The room has history | Leave it; the report history depends on it |
| "This is the organisation's only owner" | You are removing the last owner | Make someone else an owner first |
| "Admin access required" | You are signed in without an administrator account | Check which email you are signed in as |
| "That sign-in link is incomplete or has already been used" | The link was already used, or redirect URLs are misconfigured | Request a new one; if it keeps happening, see Part 0 item 2 |
| My reports have disappeared | The Personal / organisation switch | Switch back to the organisation (Part 7) |
| A QR code leads nowhere | It was generated with the wrong Base URL, or the room was deleted | Regenerate it with the live address and reprint |
| A password reset email never arrived | Check the spam folder first. Supabase rate-limits these, so a burst of requests gets throttled | Wait a few minutes and try once more; if nothing ever arrives, see Part 0 item 2 |
| Electricians are not getting assignment emails | `RESEND_API_KEY` is unset, or the sending domain is not verified in Resend | See Part 0 item 5. Until the domain is verified, only your own address receives mail |

**Before escalating anything to your developer, check two things:** which email
address you are signed in as, and whether the context switch is on Personal or the
organisation. Between them those explain most of what looks like a broken system.

---

## What FaultFx does not do yet

Worth knowing before you promise any of it to a customer:

- **Only job activity sends email.** The electrician is emailed when a fault is
  assigned to them, and the client when that job is accepted, started or completed.
  Nothing else notifies anybody: an electrician waiting on NTA verification is not
  told when you approve them, an unsigned receipt sits unsigned in silence, a
  cancelled job is not announced, and a newly reported fault does not alert you.
  Those still need somebody watching the dashboard.
- **There is no SMS and no push notification.** Email only.
- **The Terms of Service and Privacy Policy links do not work.** They are shown
  during registration and both lead to missing pages.
- **NTA numbers are not checked automatically.** Verification is you, reading the
  number and confirming it against the NTA's records.
- **Priority ranking is keyword matching, not judgement.** It is useful for sorting a
  queue. It is not a safety assessment, and an unusually worded report describing
  something dangerous can come out as low priority. Read critical-sounding reports
  yourself.
- **An account's type cannot be changed in the app.** Client and electrician are
  fixed at sign-up. Changing one, or granting administrator, needs a developer.

---

## A sensible first setup, in order

1. Register your own account (Part 1).
2. Have yourself promoted to administrator (Part 2).
3. Register the customer (Part 3).
4. Add their rooms, each one assigned to that customer (Part 4).
5. Generate one QR code, check the Base URL, print it, scan it with your phone
   (Part 5).
6. Print the rest and mount them.
7. Have the customer's staff register (Part 1), and have the owner add them (Part 6).
8. Walk one fault all the way through yourself — report it, assign it, complete it —
   before you hand the system over. Check that the assignment email actually arrived;
   that is the step most likely to be silently misconfigured.

That last step takes twenty minutes and is worth every one of them.
