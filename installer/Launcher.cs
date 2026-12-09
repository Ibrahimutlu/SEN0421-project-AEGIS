using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using System.Reflection;
[assembly: AssemblyTitle("AEGIS")]
[assembly: AssemblyDescription("Accessibility Evaluation and Guided Improvement System")]
[assembly: AssemblyCompany("SDS-09 academic project team")]
[assembly: AssemblyVersion("1.1.0.0")]
[assembly: AssemblyFileVersion("1.1.0.0")]

internal static class Launcher {
  [STAThread]
  private static int Main(string[] args) {
    try {
      string root = AppDomain.CurrentDomain.BaseDirectory;
      bool stop = args.Length > 0 && args[0].Equals("/stop", StringComparison.OrdinalIgnoreCase);
      string option = args.Length > 0 && args[0].Equals("/tour", StringComparison.OrdinalIgnoreCase) ? " --tour" : args.Length > 0 && args[0].Equals("/help", StringComparison.OrdinalIgnoreCase) ? " --help" : "";
      var start = new ProcessStartInfo {
        FileName = Path.Combine(root, "runtime", "node.exe"),
        Arguments = "--import tsx \"" + Path.Combine(root, "tools", stop ? "stop.mjs" : "launcher.mjs") + "\"" + option,
        WorkingDirectory = Path.Combine(root, "app"),
        UseShellExecute = false, CreateNoWindow = true, WindowStyle = ProcessWindowStyle.Hidden
      };
      using (var process = Process.Start(start)) {
        if (stop) { if (!process.WaitForExit(10000)) return 1; return process.ExitCode; }
        if (process.WaitForExit(2500) && process.ExitCode != 0) {
          MessageBox.Show("AEGIS could not start. Read application.log in the AEGIS logs folder under your Windows Local AppData. Keep the installed runtime and browser files together.", "AEGIS startup", MessageBoxButtons.OK, MessageBoxIcon.Error); return 1;
        }
      }
      return 0;
    } catch (Exception error) {
      MessageBox.Show("AEGIS could not launch: " + error.Message, "AEGIS startup", MessageBoxButtons.OK, MessageBoxIcon.Error); return 1;
    }
  }
}
