// DraftingTool.cs - the Windows helper of the Drafting Tool (see README "Install and start").
// Setup.cmd builds it on the user's PC with the C# compiler that comes with Windows, into
// windows\DraftingTool.exe (not in Git). A page opened from file:// cannot be handed a file by
// Windows and cannot read files itself, but it can load a script next to it. So the helper copies
// the file into inbox\<id>.js and opens index.html?inbox=<id> in an Edge app window (own window,
// no tabs or address bar: msedge --app=<url>); js/io.js loads it.
//
//   DraftingTool.exe <file>                     open a .dtool drawing, or a PDF or picture as background
//   DraftingTool.exe                            open the tool
//   DraftingTool.exe /register | /unregister    .dtool files and the "Drafting Tool" shortcuts on the
//                                               desktop and in the Start menu, this Windows user only
//   DraftingTool.exe /greenshot-add [close]     "Drafting tool" in Greenshot's menu (also /greenshot-remove)
//
// windows\open-file.ps1 does the same where company rules do not let this program run.
// Exit codes: 0 done, 1 failed, 2 Greenshot is running (run again with "close"), 3 no Greenshot settings.
// Keep to C# 5: the compiler that comes with Windows knows nothing newer.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using Microsoft.Win32;

static class DraftingTool
{
    const string ProgId = "DraftingTool.Drawing";
    const string MenuName = "Drafting tool";            // the entry in Greenshot's menu
    const int KeepMinutes = 3;                          // hand-over files are deleted after this
    static readonly string[] Types = { ".dtool", ".json", ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".webp" };

    static string WinDir { get { return AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\'); } }
    static string Root { get { return Path.GetDirectoryName(WinDir); } }  // the folder with index.html

    [STAThread]
    static int Main(string[] args)
    {
        string cmd = args.Length > 0 && args[0].StartsWith("/") ? args[0].ToLowerInvariant() : null;
        bool close = args.Length > 1 && args[1].ToLowerInvariant() == "close";
        try
        {
            if (cmd == "/register") return Register();
            if (cmd == "/unregister") return Unregister();
            if (cmd == "/greenshot-add") return Greenshot(true, close);
            if (cmd == "/greenshot-remove") return Greenshot(false, close);
            if (cmd != null) throw new Exception("Unknown command " + args[0]);
            return Open(args.Length > 0 ? args[0] : null);
        }
        catch (Exception e)
        {
            if (cmd == null) MessageBoxW(IntPtr.Zero, "The Drafting Tool could not open the file.\n\n" + e.Message, "Drafting Tool", 0x30);
            else Console.Error.WriteLine(e.Message);
            return 1;
        }
    }

    // ---------- handing a file over to the page ----------
    static int Open(string file)
    {
        string index = Path.Combine(Root, "index.html");
        if (!File.Exists(index)) throw new Exception("index.html was not found next to the windows folder. Run Setup.cmd again after moving the tool folder.");
        string url = new Uri(index).AbsoluteUri, written = null;
        if (file != null)
        {
            file = Path.GetFullPath(file);
            if (!File.Exists(file)) throw new Exception("The file was not found:\n" + file);
            if (Array.IndexOf(Types, Path.GetExtension(file).ToLowerInvariant()) < 0)
                throw new Exception("This file type is not supported. Use a .dtool drawing, a PDF or a picture.");
            byte[] data;
            using (var f = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
            {
                data = new byte[f.Length];
                int n = 0;
                while (n < data.Length) { int r = f.Read(data, n, data.Length - n); if (r <= 0) break; n += r; }
            }
            string inbox = Path.Combine(Root, "inbox");
            Directory.CreateDirectory(inbox);
            Cleanup(inbox);
            string id = DateTime.Now.ToString("yyyyMMdd-HHmmss") + "-" + Guid.NewGuid().ToString("N").Substring(0, 6);
            written = Path.Combine(inbox, id + ".js");
            File.WriteAllText(written, "// handed over from Windows by DraftingTool.exe, deleted after a few minutes\n" +
                "window.DT_INBOX = {\"id\":\"" + id + "\",\"name\":\"" + JsString(Path.GetFileName(file)) +
                "\",\"data\":\"" + Convert.ToBase64String(data) + "\"};\n", Encoding.ASCII);
            url += "?inbox=" + id;
        }
        StartEdge(url);
        if (written != null)
        {
            Thread.Sleep(KeepMinutes * 60000); // the page has long read it by now; do not leave plans lying around
            try { File.Delete(written); } catch (Exception) { }
        }
        return 0;
    }

    static void Cleanup(string inbox)
    {
        foreach (string f in Directory.GetFiles(inbox, "*.js"))
        {
            try { if (File.GetLastWriteTimeUtc(f) < DateTime.UtcNow.AddMinutes(-KeepMinutes)) File.Delete(f); }
            catch (Exception) { }
        }
    }

    // ASCII only, so the script reads the same whatever encoding the browser assumes
    static string JsString(string s)
    {
        var b = new StringBuilder();
        foreach (char c in s)
        {
            if (c < 32 || c > 126 || c == '"' || c == '\\') b.Append("\\u").Append(((int)c).ToString("x4"));
            else b.Append(c);
        }
        return b.ToString();
    }

    static void StartEdge(string url)
    {
        string edge = FindEdge();
        if (edge != null) Process.Start(new ProcessStartInfo(edge, "--app=\"" + url + "\"") { UseShellExecute = false });
        else Process.Start("microsoft-edge:" + url);
    }

    static string FindEdge()
    {
        var places = new List<string>();
        foreach (RegistryKey hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            foreach (string key in new[] { @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe", @"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" })
            {
                using (RegistryKey k = hive.OpenSubKey(key))
                {
                    if (k != null && k.GetValue("") is string) places.Add(((string)k.GetValue("")).Trim('"'));
                }
            }
        }
        foreach (string pf in new[] { "ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA" })
        {
            string d = Environment.GetEnvironmentVariable(pf);
            if (!string.IsNullOrEmpty(d)) places.Add(Path.Combine(d, @"Microsoft\Edge\Application\msedge.exe"));
        }
        foreach (string p in places) if (File.Exists(p)) return p;
        return null;
    }

    // ---------- .dtool files (HKEY_CURRENT_USER only) ----------
    static int Register()
    {
        string exe = Path.Combine(WinDir, "DraftingTool.exe");
        string icon = Path.Combine(WinDir, "drafting-tool.ico");
        Unblock(Root);
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(@"Software\Classes\.dtool")) k.SetValue("", ProgId);
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(@"Software\Classes\.dtool\OpenWithProgids")) k.SetValue(ProgId, "");
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(@"Software\Classes\" + ProgId)) k.SetValue("", "Drafting Tool drawing");
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(@"Software\Classes\" + ProgId + @"\DefaultIcon")) k.SetValue("", File.Exists(icon) ? icon : exe + ",0");
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(@"Software\Classes\" + ProgId + @"\shell\open\command")) k.SetValue("", "\"" + exe + "\" \"%1\"");
        foreach (string lnk in Shortcuts()) Shortcut(lnk, exe, File.Exists(icon) ? icon : exe);
        SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero); // file types changed: Explorer shows the new icon
        return 0;
    }

    static int Unregister()
    {
        using (RegistryKey k = Registry.CurrentUser.OpenSubKey(@"Software\Classes\.dtool", true))
        {
            if (k != null && (k.GetValue("") as string) == ProgId) k.DeleteValue("");
        }
        using (RegistryKey k = Registry.CurrentUser.OpenSubKey(@"Software\Classes\.dtool\OpenWithProgids", true))
        {
            if (k != null && k.GetValue(ProgId) != null) k.DeleteValue(ProgId);
        }
        DeleteIfEmpty(@"Software\Classes\.dtool\OpenWithProgids");
        DeleteIfEmpty(@"Software\Classes\.dtool");
        Registry.CurrentUser.DeleteSubKeyTree(@"Software\Classes\" + ProgId, false);
        foreach (string lnk in Shortcuts()) if (File.Exists(lnk)) File.Delete(lnk);
        SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero);
        return 0;
    }

    // "Drafting Tool" on the desktop and in the Start menu: opens the tool in its own window
    static string[] Shortcuts()
    {
        return new[] {
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Drafting Tool.lnk"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Drafting Tool.lnk") };
    }

    static void Shortcut(string lnk, string target, string icon)
    {
        Type t = Type.GetTypeFromProgID("WScript.Shell");
        object shell = Activator.CreateInstance(t);
        object s = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { lnk });
        Type st = s.GetType();
        st.InvokeMember("TargetPath", BindingFlags.SetProperty, null, s, new object[] { target });
        st.InvokeMember("Arguments", BindingFlags.SetProperty, null, s, new object[] { "" }); // an existing shortcut keeps its old values
        st.InvokeMember("WindowStyle", BindingFlags.SetProperty, null, s, new object[] { 1 });
        st.InvokeMember("IconLocation", BindingFlags.SetProperty, null, s, new object[] { icon });
        st.InvokeMember("Description", BindingFlags.SetProperty, null, s, new object[] { "Drafting Tool: scaled sketches on PDF plans" });
        st.InvokeMember("Save", BindingFlags.InvokeMethod, null, s, null);
    }

    static void DeleteIfEmpty(string key)
    {
        using (RegistryKey k = Registry.CurrentUser.OpenSubKey(key))
        {
            if (k == null || k.SubKeyCount > 0 || k.ValueCount > 0) return;
        }
        Registry.CurrentUser.DeleteSubKey(key, false);
    }

    // A folder downloaded as ZIP carries a "came from the internet" mark on every file
    static void Unblock(string dir)
    {
        foreach (string f in Directory.GetFiles(dir, "*", SearchOption.AllDirectories))
        {
            if (f.IndexOf(@"\.git\", StringComparison.OrdinalIgnoreCase) < 0) DeleteFileW(f + ":Zone.Identifier");
        }
    }

    // ---------- Greenshot's menu ----------
    // Greenshot writes its settings file when it closes, so it is only changed while Greenshot is closed.
    static int Greenshot(bool add, bool close)
    {
        string ini = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), @"Greenshot\Greenshot.ini");
        if (!File.Exists(ini)) return 3;
        string text = File.ReadAllText(ini), command = Path.Combine(WinDir, "DraftingTool.exe");
        if (!add && text.IndexOf("Commandline." + MenuName + "=") < 0) return 0; // nothing to remove
        if (add && text.IndexOf("Commandline." + MenuName + "=" + command + "\r\n") >= 0 && text.IndexOf("Argument." + MenuName + "=\"{0}\"") >= 0) return 0; // already there
        Process[] running = Process.GetProcessesByName("Greenshot");
        if (running.Length > 0 && !close) return 2;
        string restart = null;
        foreach (Process p in running)
        {
            try { restart = p.MainModule.FileName; } catch (Exception) { }
        }
        if (restart != null) Process.Start(restart, "/exit"); // Greenshot's own way to close; it saves its settings
        foreach (Process p in running)
        {
            if (!p.WaitForExit(15000)) { try { p.Kill(); p.WaitForExit(5000); } catch (Exception) { } }
        }
        EditIni(ini, add ? command : null, "\"{0}\"");
        if (restart != null) Process.Start(restart);
        return 0;
    }

    // Removes the entry and adds it again with this command (none = only remove). Keeps everything else.
    static void EditIni(string ini, string command, string argument)
    {
        byte[] raw = File.ReadAllBytes(ini);
        bool bom = raw.Length > 2 && raw[0] == 0xEF && raw[1] == 0xBB && raw[2] == 0xBF;
        var lines = new List<string>(File.ReadAllLines(ini, Encoding.UTF8));
        string backup = ini + ".before-drafting-tool";
        if (!File.Exists(backup)) File.Copy(ini, backup);

        int start = lines.FindIndex(l => l.Trim().Equals("[ExternalCommand]", StringComparison.OrdinalIgnoreCase));
        if (start < 0) { lines.Add("[ExternalCommand]"); start = lines.Count - 1; }
        int end = start + 1;
        while (end < lines.Count && !lines[end].TrimStart().StartsWith("[")) end++;
        int commands = -1;
        for (int i = end - 1; i > start; i--)
        {
            string key = lines[i].Split('=')[0].Trim();
            if (key == "Commandline." + MenuName || key == "Argument." + MenuName || key == "RunInbackground." + MenuName)
            {
                lines.RemoveAt(i); end--;
            }
        }
        for (int i = start + 1; i < end; i++) if (lines[i].Split('=')[0].Trim() == "Commands") commands = i;
        var names = new List<string>();
        if (commands >= 0)
        {
            foreach (string n in lines[commands].Substring(lines[commands].IndexOf('=') + 1).Split(','))
            {
                if (n.Trim().Length > 0 && n.Trim() != MenuName) names.Add(n.Trim());
            }
        }
        if (command != null) names.Add(MenuName);
        if (commands < 0) { lines.Insert(start + 1, ""); commands = start + 1; end++; }
        lines[commands] = "Commands=" + string.Join(",", names);
        if (command != null)
        {
            lines.InsertRange(commands + 1, new[] {
                "Commandline." + MenuName + "=" + command,
                "Argument." + MenuName + "=" + argument,
                "RunInbackground." + MenuName + "=True" });
        }
        File.WriteAllText(ini, string.Join("\r\n", lines) + "\r\n", new UTF8Encoding(bom));
    }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int MessageBoxW(IntPtr h, string text, string caption, uint type);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool DeleteFileW(string path);
    [DllImport("shell32.dll")] static extern void SHChangeNotify(int e, uint f, IntPtr a, IntPtr b);
}
