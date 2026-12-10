import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

export const config = { api: { bodyParser: false } };

function makeServer() {
  const server = new McpServer({
    name: "lirik-coding",
    version: "1.0.0"
  });

  server.tool(
    "create_lyric_coding_storyboard",
    "Create a detailed coding-lyric video storyboard from supplied lyrics. This version prepares a storyboard; it does not render an MP4.",
    {
      lyrics: z.string().min(1).max(12000),
      aspect_ratio: z.enum(["9:16", "16:9"]).default("9:16"),
      language: z.enum(["TypeScript", "JavaScript", "Python"]).default("TypeScript"),
      visual_style: z.enum(["neon_dark", "oled_minimal", "cinematic_ide"]).default("neon_dark"),
      duration_seconds: z.number().positive().max(900).optional(),
      timestamp_notes: z.string().max(12000).optional()
    },
    async ({ lyrics, aspect_ratio, language, visual_style, duration_seconds, timestamp_notes }) => {
      const lines = lyrics.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const scenes = lines.map((lyric, index) => ({
        scene: index + 1,
        lyric,
        editor_action: "Type code character-by-character with syntax highlighting; keep the active token synchronized to the supplied timing.",
        camera: index % 2 === 0 ? "Slow macro push-in with a slight rightward drift" : "Slow macro push-in with a slight leftward drift",
        visual_effects: [
          "Glowing caret",
          "Subtle floating particles",
          "Brief autocomplete suggestion",
          "Soft active-line illumination"
        ],
        timing: timestamp_notes
          ? "Use the user's supplied timing notes; do not shift lyric order."
          : "Exact vocal timing has not been supplied and must be established during audio editing."
      }));

      const output = aspect_ratio === "9:16"
        ? { width: 1080, height: 1920 }
        : { width: 1920, height: 1080 };

      const result = {
        project: "lirik-coding",
        status: "storyboard_ready_render_not_performed",
        output: {
          format: "MP4",
          ...output,
          aspect_ratio,
          video_codec: "H.264",
          pixel_format: "yuv420p"
        },
        audio: {
          duration_seconds: duration_seconds ?? null,
          timestamp_notes: timestamp_notes ?? null
        },
        editor: {
          visual_style,
          language,
          inspiration: "Dark VS Code-inspired coding editor; do not reproduce proprietary logos."
        },
        motion: {
          typing: "Character-by-character",
          camera: "Smooth macro movement; pull back for the final beat",
          depth_of_field: "Sharp central editor region with restrained background blur"
        },
        scenes,
        production_checklist: [
          "Inspect the supplied audio and determine vocal/word onsets.",
          "Map lyric segments to code tokens without changing the words.",
          "Render editor frames at the requested aspect ratio.",
          "Add restrained glow, particles, autocomplete, and terminal moments.",
          "Encode MP4 using H.264 and yuv420p.",
          "Inspect a 4-by-4 contact sheet of 16 sampled frames before delivery."
        ],
        limitation: "This initial MCP app generates storyboards and production instructions only. It does not yet render or return MP4 video files."
      };

      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
      };
    }
  );

  server.tool(
    "get_lirik_coding_render_requirements",
    "Return the recommended output and rendering requirements for a lirik-coding video.",
    {
      aspect_ratio: z.enum(["9:16", "16:9"]).default("9:16")
    },
    async ({ aspect_ratio }) => {
      const result = {
        aspect_ratio,
        resolution: aspect_ratio === "9:16" ? "1080x1920" : "1920x1080",
        format: "MP4",
        codec: "H.264",
        pixel_format: "yuv420p",
        suggested_rendering_stack: ["Python", "Pillow", "OpenCV", "NumPy", "FFmpeg"],
        quality_control: "Review a contact sheet containing 16 evenly sampled frames.",
        current_capability: "Storyboard generation only; video rendering worker is not included."
      };
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  return server;
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.statusCode = 200;
    res.end(JSON.stringify({
      name: "lirik-coding",
      version: "1.0.0",
      transport: "Streamable HTTP",
      mcp_endpoint: "/api/mcp",
      status: "online"
    }));
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("allow", "GET, POST");
    res.statusCode = 405;
    res.end("Method Not Allowed");
    return;
  }

  const server = makeServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (error) {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("content-type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify({
      error: "MCP request failed",
      detail: error instanceof Error ? error.message : String(error)
    }));
  }
}
