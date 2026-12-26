package com.darshan.samerow;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** One cover. The download starts on the first read, so asking for a cover never makes other requests wait. */
class Cover extends InputStream {
  private final String url, agent;
  private final File file;
  private InputStream in;

  Cover(String url, String agent, File file) { this.url = url; this.agent = agent; this.file = file; }

  private InputStream open() throws IOException {
    if (in != null) return in;
    if (file.exists()) file.setLastModified(System.currentTimeMillis());
    else fetch();
    return in = new FileInputStream(file);
  }

  private void fetch() throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    c.setConnectTimeout(10000);
    c.setReadTimeout(20000);
    c.setRequestProperty("User-Agent", agent);
    File tmp = null;
    try {
      String type = c.getContentType();
      if (c.getResponseCode() != 200 || type == null || !type.startsWith("image/")) throw new IOException("no cover");
      file.getParentFile().mkdirs();
      tmp = File.createTempFile("get", null, file.getParentFile());
      try (InputStream from = c.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
        byte[] buf = new byte[16384];
        for (int k; (k = from.read(buf)) > 0; ) out.write(buf, 0, k);
      }
      if (!tmp.renameTo(file)) throw new IOException("not saved");
      tmp = null;
    } finally {
      c.disconnect();
      if (tmp != null) tmp.delete();
    }
  }

  @Override public int read() throws IOException { return open().read(); }
  @Override public int read(byte[] b, int off, int len) throws IOException { return open().read(b, off, len); }
  @Override public int available() throws IOException { return in == null ? 0 : in.available(); }
  @Override public void close() throws IOException { if (in != null) in.close(); }
}
