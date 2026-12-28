// The sound helper (Windows): plays what the studio sends it straight to the sound card, as a music program with an ASIO driver would.
// The studio (instruments/studio/direct.js) connects to it on this computer only and sends its mix, a few milliseconds at a time.
//   exclusive = the sound card belongs to the helper alone: least delay, other programs are silent meanwhile
//   shared    = beside other programs, with the smallest block Windows allows
// Alone, no screen recorder hears anything. So while one runs (Filming()) the card is shared, and taken alone again afterwards.
// The card is only taken while the studio is connected and plays. Built by tools/sound/start.py with the C# compiler that is part of Windows.
// What comes in over the connection: binary = sound (float, left right left right), text = "open exclusive 144" | "close" | "cushion 96" | "clear" | "?".
// Every text is answered with the numbers in Stats().
using System; using System.Diagnostics; using System.Globalization; using System.Net; using System.Net.Sockets; using System.Runtime.InteropServices;
using System.Security.Cryptography; using System.Text; using System.Threading;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator { }
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IEnumerator {
  int Unused(int f, int m, out IntPtr c); [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IDevice d); }
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDevice {
  [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); int Unused(int a, out IntPtr p); [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id); }
[ComImport, Guid("7ED4EE07-8E67-4CD4-8C1A-2B7A5987AD42"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IClient {
  [PreserveSig] int Initialize(int mode, int flags, long dur, long per, IntPtr f, IntPtr s); [PreserveSig] int GetBufferSize(out uint n); [PreserveSig] int GetStreamLatency(out long l); [PreserveSig] int GetCurrentPadding(out uint n);
  [PreserveSig] int IsFormatSupported(int mode, IntPtr f, IntPtr near); [PreserveSig] int GetMixFormat(out IntPtr f); [PreserveSig] int GetDevicePeriod(out long d, out long min); [PreserveSig] int Start(); [PreserveSig] int Stop(); [PreserveSig] int Reset();
  [PreserveSig] int SetEventHandle(IntPtr h); [PreserveSig] int GetService(ref Guid g, [MarshalAs(UnmanagedType.IUnknown)] out object o);
  [PreserveSig] int IsOffloadCapable(int c, out int b); [PreserveSig] int SetClientProperties(IntPtr p); [PreserveSig] int GetBufferSizeLimits(IntPtr f, int e, out long a, out long b);
  [PreserveSig] int GetSharedModeEnginePeriod(IntPtr f, out uint usual, out uint step, out uint min, out uint max); [PreserveSig] int GetCurrentSharedModeEnginePeriod(out IntPtr f, out uint p); [PreserveSig] int InitializeSharedAudioStream(int flags, uint period, IntPtr f, IntPtr s); }
[ComImport, Guid("F294ACFC-3146-4483-A7BF-ADDCA7C260E2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IRender { [PreserveSig] int GetBuffer(uint n, out IntPtr p); [PreserveSig] int ReleaseBuffer(uint n, int flags); }
[ComImport, Guid("CD63314F-3FBA-4A1B-812C-EF96358728E7"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IClock { [PreserveSig] int GetFrequency(out ulong f); [PreserveSig] int GetPosition(out ulong p, out ulong qpc); }
[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IVolume {
  int a(IntPtr p); int b(IntPtr p); int c(out uint n); int d(float v, IntPtr g); int e(float v, IntPtr g); [PreserveSig] int GetMasterVolumeLevel(out float db); int f(out float v); int g(uint c, float v, IntPtr x); int h(uint c, float v, IntPtr x);
  int i(uint c, out float v); int j(uint c, out float v); int k(int m, IntPtr g); [PreserveSig] int GetMute(out int m); int l(out uint a, out uint b); int m(IntPtr g); int n(IntPtr g); [PreserveSig] int QueryHardwareSupport(out uint bits); }

unsafe static class Helper {
  [DllImport("avrt.dll", CharSet = CharSet.Unicode)] static extern IntPtr AvSetMmThreadCharacteristicsW(string task, ref int i);
  [DllImport("winmm.dll")] static extern int timeBeginPeriod(int ms);

  // ---------- what comes in waits here ----------
  const int SIZE = 1 << 15, TAPS = 16, STEPS = 256;                          // frames in the ring; a sinc of 16 points at 256 places between two frames
  static readonly float[] ring = new float[SIZE * 2], sinc = new float[(STEPS + 1) * TAPS];
  static long wr; static double rd;
  static volatile int cushion = 96, floor = 96, felt = -1;                   // frames that should still be there when a block has been taken. It grows when that was too few and goes back to the player's own (floor) after a while; too few at the same place twice, and it stays
  static long dropped, jumped; static double ratio = 1, lowNow = 1e9, low, waiting, gapMs; static long arrived;
  // ---------- the sound card ----------
  static readonly object door = new object(); static volatile int turn; static Thread player;
  static volatile string mode = "closed", error = ""; static uint block, buffer; static int rate, bits; static double cardMs; static bool soft;

  static void Check(int hr, string what) { if (hr < 0) throw new Exception(what + " 0x" + hr.ToString("x8")); }
  static object Get(object from, Type t) { var g = t.GUID; object o; IDevice d = from as IDevice; Check(d != null ? d.Activate(ref g, 23, IntPtr.Zero, out o) : ((IClient)from).GetService(ref g, out o), t.Name); return o; }
  static IDevice Card(out string id) { IDevice d; Check(((IEnumerator)new Enumerator()).GetDefaultAudioEndpoint(0, 0, out d), "no sound output"); d.GetId(out id); return d; }
  static int Rate() { string id; IntPtr f; var c = (IClient)Get(Card(out id), typeof(IClient)); c.GetMixFormat(out f); int r = Marshal.ReadInt32(f, 4); Marshal.FreeCoTaskMem(f); Free(c); return r; }

  static void Free(object o) { if (o != null) Marshal.FinalReleaseComObject(o); }      // all of them, or the card stays taken until the memory is tidied

  static IntPtr Format(int sr, int size, int valid) {                       // WAVEFORMATEXTENSIBLE, whole numbers, stereo
    var f = Marshal.AllocHGlobal(40); int frame = size / 8 * 2; Marshal.WriteInt16(f, 0, unchecked((short)0xFFFE)); Marshal.WriteInt16(f, 2, 2); Marshal.WriteInt32(f, 4, sr); Marshal.WriteInt32(f, 8, sr * frame); Marshal.WriteInt16(f, 12, (short)frame);
    Marshal.WriteInt16(f, 14, (short)size); Marshal.WriteInt16(f, 16, 22); Marshal.WriteInt16(f, 18, (short)valid); Marshal.WriteInt32(f, 20, 3); Marshal.Copy(new Guid("00000001-0000-0010-8000-00aa00389b71").ToByteArray(), 0, f + 24, 16); return f; }

  static void Play(string how, uint want, int mine) {
    IClient c = null; IRender r = null; IClock clock = null; IVolume vol = null; try {
      string id, now; var card = Card(out id); c = (IClient)Get(card, typeof(IClient)); IntPtr f; c.GetMixFormat(out f); int ch = Marshal.ReadInt16(f, 2), sr = Marshal.ReadInt32(f, 4), task = 0; bool only = how == "exclusive"; var ready = new AutoResetEvent(false);
      if (only) {
        ch = 2; bits = 0; foreach (var b in new[] { new[] { 32, 24 }, new[] { 24, 24 }, new[] { 16, 16 } }) { f = Format(sr, b[0], b[1]); if (c.IsFormatSupported(1, f, IntPtr.Zero) == 0) { bits = b[0]; break; } } if (bits == 0) throw new Exception("this sound card can't be used alone at " + sr + " Hz");
        long usual, min; c.GetDevicePeriod(out usual, out min); long per = Math.Max(min, (long)Math.Ceiling(1e7 * want / sr)); int hr = c.Initialize(1, 0x40000, per, per, f, IntPtr.Zero);
        if ((uint)hr == 0x88890019) { uint n; c.GetBufferSize(out n); per = (long)(1e7 * n / sr + .5); Free(c); c = (IClient)Get(card, typeof(IClient)); hr = c.Initialize(1, 0x40000, per, per, f, IntPtr.Zero); }      // the card wants a block that fits its own
        if ((uint)hr == 0x8889000A) throw new Exception("another program has the sound card to itself"); if ((uint)hr == 0x8889000E) throw new Exception("Windows doesn't let programs take this sound card"); Check(hr, "open");
      } else { uint usual, step, min, max; Check(c.GetSharedModeEnginePeriod(f, out usual, out step, out min, out max), "block"); block = Math.Max(min, Math.Min(max, (want + step - 1) / step * step)); Check(c.InitializeSharedAudioStream(0x40000, block, f, IntPtr.Zero), "open"); bits = 0; }
      Check(c.GetBufferSize(out buffer), "size"); if (only) block = buffer; Check(c.SetEventHandle(ready.SafeWaitHandle.DangerousGetHandle()), "event");
      r = (IRender)Get(c, typeof(IRender)); clock = (IClock)Get(c, typeof(IClock)); ulong freq; clock.GetFrequency(out freq); vol = (IVolume)Get(card, typeof(IVolume)); uint can; vol.QueryHardwareSupport(out can); soft = only && (can & 1) == 0;      // a card without a volume of its own would play at full level when it's taken alone
      AvSetMmThreadCharacteristicsW("Pro Audio", ref task); Thread.CurrentThread.Priority = ThreadPriority.Highest; IntPtr p; r.GetBuffer(block, out p); r.ReleaseBuffer(block, 2); long sent = block;
      rate = sr; error = ""; dropped = jumped = 0; lowNow = 1e9; Check(c.Start(), "start"); mode = how; bool dry = true; float gain = 0, level = soft ? 0 : 1, goal = level; int count = 0, look = 0, calm = 0; uint dice = 1;
      while (turn == mine) {
        if (!ready.WaitOne(1000)) { uint q; Check(c.GetCurrentPadding(out q), "the sound card is gone"); continue; }
        uint n = block; if (!only) { uint pad; Check(c.GetCurrentPadding(out pad), "the sound card is gone"); if (pad >= 2 * block) continue; n = Math.Min(buffer - pad, block); }
        Check(r.GetBuffer(n, out p), "the sound card is gone"); bool last = !dry;      // last: it runs out in this block, so what is left fades; after that it waits until there is enough again
        double have = Volatile.Read(ref wr) - rd - TAPS / 2, need = n * ratio;
        if (dry && have >= need + cushion) { dry = false; rd += have - need - cushion; have = need + cushion; }
        else if (!dry && have < need) { dry = true; if ((Stopwatch.GetTimestamp() - Volatile.Read(ref arrived)) * 1000 / Stopwatch.Frequency < 80 && sent > sr) { dropped++; calm = 0; if (cushion < 1024) { if (felt >= 0 && cushion <= felt + 16) floor = Math.Max(floor, cushion + 32); felt = cushion; cushion += 32; } } }      // nothing at all for longer: the page stopped, that's no dropout, and neither is what happens in the first second
        for (uint i = 0; i < n; i++) {
          float a = 0, b = 0; if (have > 0 && (!dry || last)) { long at = (long)rd; int k = (int)((rd - at) * STEPS) * TAPS; for (int j = 0; j < TAPS; j++) { int x = (int)((at + j - TAPS / 2 + 1) & (SIZE - 1)) * 2; float w = sinc[k + j]; a += ring[x] * w; b += ring[x + 1] * w; } rd += ratio; have -= ratio; }
          gain += ((dry ? 0 : 1) - gain) * .02f; level += (goal - level) * .002f; a *= gain * level; b *= gain * level; if (!only) { float* q = (float*)p + i * ch; for (int j = 0; j < ch; j++) q[j] = j == 0 ? a : j == 1 ? b : 0; continue; }
          a = Math.Max(-1f, Math.Min(1f, a)); b = Math.Max(-1f, Math.Min(1f, b));
          if (bits == 32) { int* q = (int*)p + i * 2; q[0] = (int)(a * 8388607f) << 8; q[1] = (int)(b * 8388607f) << 8; }
          else if (bits == 24) { byte* q = (byte*)p + i * 6; int x = (int)(a * 8388607f), y = (int)(b * 8388607f); q[0] = (byte)x; q[1] = (byte)(x >> 8); q[2] = (byte)(x >> 16); q[3] = (byte)y; q[4] = (byte)(y >> 8); q[5] = (byte)(y >> 16); }
          else { short* q = (short*)p + i * 2; dice = dice * 1664525 + 1013904223; float d = (dice >> 16) / 65536f - .5f; q[0] = (short)Math.Max(-32768, Math.Min(32767, Math.Floor(a * 32767 + d + .5f))); q[1] = (short)Math.Max(-32768, Math.Min(32767, Math.Floor(b * 32767 + d + .5f))); }
        }
        Check(r.ReleaseBuffer(n, 0), "the sound card is gone"); sent += n; if (dry) { gain = 0; ratio = 1; lowNow = 1e9; count = 0; } else if (have < lowNow) lowNow = have;
        if ((count += (int)n) >= sr / 4 && !dry) {                            // four times a second: the two clocks (the page's and the card's) are never quite the same, so the speed follows by a hair
          low = lowNow; waiting = waiting * .7 + low * .3; double off = low - cushion; if (off > 480) {      /* the page was held up and then caught up */ rd += off; jumped++; gain = 0; ratio = 1; } else ratio = 1 + Math.Max(-.0008, Math.Min(.0008, off * 6e-6)); lowNow = 1e9; count = 0;
          ulong pos, qpc; if (clock.GetPosition(out pos, out qpc) == 0) { double ago = (Stopwatch.GetTimestamp() * 1e7 / Stopwatch.Frequency - qpc) / 1e4; cardMs = sent * 1000.0 / sr - pos * 1000.0 / freq - ago; }
          if (soft) { float db; int mute; vol.GetMasterVolumeLevel(out db); vol.GetMute(out mute); goal = mute != 0 ? 0 : (float)Math.Pow(10, db / 20); }
          if (++calm >= 100) { calm = 0; if (cushion > floor) cushion = Math.Max(floor, cushion - 16); }
          if (++look % 4 == 0) { Card(out now); if (now != id) { error = "another sound output was picked"; break; } }
        }
      }
    } catch (Exception e) { error = e.Message; } finally { if (c != null) c.Stop(); Free(r); Free(clock); Free(vol); Free(c); if (turn == mine) mode = "closed"; }
  }
  static void Open(string how, uint want) { lock (door) { asked = how; askedSize = want; Start(); } }
  static void Start() { lock (door) { Stop(); int mine = turn; dropped = 0; string how = filming ? "shared" : asked; uint want = askedSize; player = new Thread(() => Play(how, want, mine)); player.IsBackground = true; player.SetApartmentState(ApartmentState.MTA); player.Start(); for (int i = 0; i < 200 && mode == "closed" && player.IsAlive; i++) Thread.Sleep(5); } }
  static void Close() { asked = ""; Stop(); }
  static void Stop() { lock (door) { turn++; if (player != null) player.Join(1500); player = null; mode = "closed"; } }

  static string N(double v) { return (Math.Round(v * 100) / 100).ToString(CultureInfo.InvariantCulture); }
  static string Stats() { int r = rate > 0 ? rate : 48000; string m = moving ? "shared" : mode; var s = "{\"mode\":\"" + m + "\",\"filming\":" + (filming ? "true" : "false") + ",\"error\":\"" + error.Replace("\\", "").Replace("\"", "'") + "\",\"rate\":" + (m == "closed" ? Rate() : r) + ",\"block\":" + block + ",\"buffer\":" + buffer + ",\"bits\":" + bits + ",\"card\":" + N(cardMs) + ",\"waiting\":" + N(waiting * 1000 / r) + ",\"cushion\":" + cushion
      + ",\"dropped\":" + dropped + ",\"jumped\":" + jumped + ",\"gap\":" + N(gapMs) + ",\"drift\":" + N((ratio - 1) * 1e6) + ",\"soft\":" + (soft ? "true" : "false") + "}"; gapMs = 0; return s; }

  // ---------- is the screen being recorded? ----------
  // The graphics card (NVIDIA) says how many programs film with it. But a recorder looks for the sound as it starts, so its keys count too, the moment
  // they go down: alt+Z and alt+F9 (NVIDIA), win+alt+R and win+G (Windows). Only these are asked for, and only while the card is taken alone or would be.
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowTextW(IntPtr w, StringBuilder s, int most);
  [DllImport("nvml.dll")] static extern int nvmlInit_v2();
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetCount_v2(out uint n);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetHandleByIndex_v2(uint i, out IntPtr d);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetEncoderStats(IntPtr d, out uint sessions, out uint fps, out uint delay);
  static volatile string asked = ""; static volatile uint askedSize; static volatile bool filming, moving;      // asked: how the page wants the card
  static bool Down(int key) { return (GetAsyncKeyState(key) & 0x8000) != 0; }
  static void Filming() {
    var cards = new IntPtr[0]; try { uint n; if (nvmlInit_v2() == 0 && nvmlDeviceGetCount_v2(out n) == 0) { cards = new IntPtr[n]; for (uint i = 0; i < n; i++) nvmlDeviceGetHandleByIndex_v2(i, out cards[i]); } } catch (Exception) { }      // no such card
    const int STAY = 10; long until = 0, sec = Stopwatch.Frequency, look = 0; var title = new StringBuilder(64);
    while (true) {
      if (asked != "exclusive") { filming = false; until = 0; Thread.Sleep(200); continue; }
      Thread.Sleep(10); long now = Stopwatch.GetTimestamp(); bool win = Down(0x5B) || Down(0x5C), alt = Down(0x12);
      if (alt && (Down(0x5A) || Down(0x78)) || win && (Down(0x47) || alt && Down(0x52))) until = now + STAY * sec;
      if (now > look) { look = now + sec / 2;
        foreach (var d in cards) { uint n, a, b; if (d != IntPtr.Zero && nvmlDeviceGetEncoderStats(d, out n, out a, out b) == 0 && n > 0) until = Math.Max(until, now + 3 * sec); }
        if (filming) { title.Length = 0; GetWindowTextW(GetForegroundWindow(), title, 64); if (title.ToString().StartsWith("NVIDIA")) until = Math.Max(until, now + 3 * sec); } }      // its menu is still open
      bool yes = now < until; if (yes == filming) continue;
      filming = yes; lock (door) if (mode != "closed" && asked == "exclusive") { moving = true; Start(); moving = false; }
    }
  }

  // ---------- the connection: a WebSocket, only from pages of this computer ----------
  static bool Fill(NetworkStream s, byte[] b, int n) { int k = 0; while (k < n) { int g = s.Read(b, k, n - k); if (g <= 0) return false; k += g; } return true; }
  static int clients; static long idle = Stopwatch.GetTimestamp(); static object owner;
  static void Serve(TcpClient t) {
    var me = new object(); try {
      t.NoDelay = true; var s = t.GetStream(); var b = new byte[1 << 16]; int n = 0; while (true) { int g = s.Read(b, n, b.Length - n); if (g <= 0) return; n += g; if (Encoding.ASCII.GetString(b, 0, n).Contains("\r\n\r\n")) break; if (n == b.Length) return; }
      string key = null, from = ""; foreach (var l in Encoding.ASCII.GetString(b, 0, n).Split('\n')) { var x = l.Trim(); if (x.StartsWith("Sec-WebSocket-Key:", StringComparison.OrdinalIgnoreCase)) key = x.Substring(18).Trim(); if (x.StartsWith("Origin:", StringComparison.OrdinalIgnoreCase)) from = x.Substring(7).Trim(); }
      if (key == null || !(from.StartsWith("http://127.0.0.1:") || from.StartsWith("http://localhost:"))) return;
      var yes = Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + Convert.ToBase64String(SHA1.Create().ComputeHash(Encoding.ASCII.GetBytes(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))) + "\r\n\r\n"); s.Write(yes, 0, yes.Length);
      Interlocked.Increment(ref clients); var h = new byte[8]; try { while (true) {
        if (!Fill(s, h, 2)) return; int op = h[0] & 15, len = h[1] & 127; if (len == 127) return; if (len == 126) { if (!Fill(s, h, 2)) return; len = h[0] << 8 | h[1]; } if (!Fill(s, h, 4)) return; if (!Fill(s, b, len)) return;
        for (int i = 0; i < len; i++) b[i] ^= h[i & 3]; if (op == 8) return;
        if (op == 2 && owner == me) { int fr = len / 8; fixed (byte* q = b) { float* x = (float*)q; for (int i = 0; i < fr; i++) { int k = (int)((wr + i) & (SIZE - 1)) * 2; ring[k] = x[i * 2]; ring[k + 1] = x[i * 2 + 1]; } } Volatile.Write(ref wr, wr + fr);
          long now = Stopwatch.GetTimestamp(); double gap = (now - arrived) * 1000.0 / Stopwatch.Frequency; arrived = now; if (gap > gapMs && gap < 5000) gapMs = gap; }
        if (op == 1) {
          var w = Encoding.ASCII.GetString(b, 0, len).Split(' '); uint size; int c;
          if (w[0] == "open" && w.Length == 3 && uint.TryParse(w[2], out size)) { owner = me; arrived = Stopwatch.GetTimestamp(); Open(w[1] == "exclusive" ? "exclusive" : "shared", Math.Max(32, Math.Min(4096, size))); }
          if (w[0] == "close" && owner == me) Close(); if (w[0] == "cushion" && w.Length == 2 && int.TryParse(w[1], out c)) { cushion = floor = Math.Max(0, Math.Min(4096, c)); felt = -1; } if (w[0] == "clear") { dropped = jumped = 0; }
          var j = Encoding.UTF8.GetBytes(Stats()); var o = new byte[4 + j.Length]; o[0] = 0x81; o[1] = 126; o[2] = (byte)(j.Length >> 8); o[3] = (byte)j.Length; Buffer.BlockCopy(j, 0, o, 4, j.Length); s.Write(o, 0, o.Length); }
      } } finally { if (owner == me) { Close(); owner = null; } Interlocked.Decrement(ref clients); idle = Stopwatch.GetTimestamp(); }
    } catch (Exception) { } finally { t.Close(); }
  }
  static bool Alive(int port) { try { using (var c = new TcpClient()) { return c.ConnectAsync("127.0.0.1", port).Wait(1000); } } catch { return false; } }

  // helper.exe <port> <port of the studio's server>: it ends by itself a minute after both the server and the last page are gone
  [MTAThread] static int Main(string[] a) {
    for (int k = 0; k <= STEPS; k++) { double sum = 0; for (int j = 0; j < TAPS; j++) { double x = j - (TAPS / 2 - 1) - (double)k / STEPS, w = .5 + .5 * Math.Cos(Math.PI * x / (TAPS / 2)); double v = Math.Abs(x) < 1e-9 ? 1 : Math.Abs(x) >= TAPS / 2 ? 0 : Math.Sin(Math.PI * x) / (Math.PI * x) * w; sinc[k * TAPS + j] = (float)v; sum += v; } for (int j = 0; j < TAPS; j++) sinc[k * TAPS + j] /= (float)sum; }
    int port = a.Length > 0 ? int.Parse(a[0]) : 8421, server = a.Length > 1 ? int.Parse(a[1]) : 8420; var L = new TcpListener(IPAddress.Loopback, port); try { L.Start(); } catch (SocketException) { return 0; }      // one is there already
    timeBeginPeriod(1); System.Runtime.GCSettings.LatencyMode = System.Runtime.GCLatencyMode.SustainedLowLatency; try { Process.GetCurrentProcess().PriorityClass = ProcessPriorityClass.High; } catch { }
    new Thread(() => { int gone = 0; while (true) { Thread.Sleep(15000); gone = clients == 0 && !Alive(server) ? gone + 1 : 0; if (gone >= 4) Environment.Exit(0); } }) { IsBackground = true }.Start();
    new Thread(Filming) { IsBackground = true, Priority = ThreadPriority.AboveNormal }.Start();
    while (true) { var t = L.AcceptTcpClient(); var u = new Thread(() => Serve(t)); u.IsBackground = true; u.Priority = ThreadPriority.Highest; u.Start(); }
  }
}
