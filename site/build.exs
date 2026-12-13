# Builds the website from the index `whittle models pin` wrote, into a folder
# that's put on GitHub Pages with the index beside it:
#
#     elixir site/build.exs _site/index.json _site
#
# Only Elixir: EEx and JSON come with it. Nothing on the page comes from
# anywhere else, and every listing goes on it as text.
[index, out] =
  case System.argv() do
    [index, out] -> [index, out]
    _ -> raise "Say where the index is, and where the site goes: elixir site/build.exs _site/index.json _site"
  end

site = Path.dirname(__ENV__.file)
%{"models" => models} = data = index |> File.read!() |> JSON.decode!()

defmodule Site do
  def h(nil), do: ""

  def h(text) do
    text
    |> to_string()
    |> String.replace("&", "&amp;")
    |> String.replace("<", "&lt;")
    |> String.replace(">", "&gt;")
    |> String.replace("\"", "&quot;")
    |> String.replace("'", "&#39;")
  end

  # Some models say what they're for in lower case. The page starts each with a capital.
  def sentence(nil), do: ""
  def sentence(<<first::utf8, rest::binary>>), do: String.upcase(<<first::utf8>>) <> rest

  # What else is in its folder, from the files the index pins.
  def has(e) do
    files = Map.keys(e["files"] || %{})

    [
      Enum.any?(files, &String.starts_with?(&1, "lab/")) && "a lab",
      Enum.any?(files, &String.starts_with?(&1, "skills/")) && "its own skills",
      "tests.json" in files && "tests",
      is_map(e["adapter"]) && "a shared adapter, so its tiny reader works from the first request"
    ]
    |> Enum.filter(&is_binary/1)
    |> case do
      [] -> ""
      parts -> "With " <> Enum.join(parts, ", ")
    end
  end
end

commit =
  case System.cmd("git", ["rev-parse", "HEAD"], stderr_to_stdout: true) do
    {sha, 0} -> String.trim(sha)
    _ -> String.duplicate("0", 40)
  end

repo = System.get_env("GITHUB_REPOSITORY") || "filipecabaco/whittle-models"
css = File.read!(Path.join(site, "style.css"))
js = File.read!(Path.join(site, "app.js"))

html =
  EEx.eval_file(Path.join(site, "index.html.eex"),
    assigns: [
      models: Enum.sort_by(models, & &1["name"]),
      repo: repo,
      commit: commit,
      format: data["format"] || 1,
      # The orchestrator's shared adapter, if the index pins one.
      orchestrator: data["orchestrator"],
      # Changes when the CSS or script does, so a browser doesn't keep an old copy.
      v: :crypto.hash(:sha256, css <> js) |> Base.encode16(case: :lower) |> binary_part(0, 8)
    ],
    engine: EEx.SmartEngine
  )

File.mkdir_p!(out)
File.write!(Path.join(out, "index.html"), html)
File.write!(Path.join(out, "style.css"), css)
File.write!(Path.join(out, "app.js"), js)
File.rm_rf!(Path.join(out, "assets"))
File.cp_r!(Path.join(site, "assets"), Path.join(out, "assets"))
File.cp!(Path.join(site, "assets/brand/favicon.ico"), Path.join(out, "favicon.ico"))
if Path.expand(index) != Path.expand(Path.join(out, "index.json")), do: File.cp!(index, Path.join(out, "index.json"))
# GitHub Pages shouldn't run it through Jekyll.
File.write!(Path.join(out, ".nojekyll"), "")
IO.puts("Built #{out}/index.html: #{length(models)} models.")
