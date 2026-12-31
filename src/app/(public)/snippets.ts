const url = "https://your-domain.com/api/v1/chat/completions";
const body =
  '{"model":"tokengate","messages":[{"role":"user","content":"Hello"}]}';
export const snippets = {
  Go: `package main
import ("bytes";"fmt";"net/http";"os";"io")
func main(){
  req,err:=http.NewRequest("POST","${url}",bytes.NewBufferString(${JSON.stringify(body)}))
  if err!=nil {panic(err)}
  req.Header.Set("Authorization","Bearer "+os.Getenv("TOKENGATE_API_KEY"))
  req.Header.Set("Content-Type","application/json")
  res,err:=http.DefaultClient.Do(req)
  if err!=nil {panic(err)}
  defer res.Body.Close()
  fmt.Println(res.Status)
  io.Copy(os.Stdout,res.Body)
}`,
  Java: `import java.net.URI;
import java.net.http.*;
class Example {
  public static void main(String[] args) throws Exception {
    var request = HttpRequest.newBuilder(URI.create("${url}"))
      .header("Authorization","Bearer "+System.getenv("TOKENGATE_API_KEY"))
      .header("Content-Type","application/json")
      .POST(HttpRequest.BodyPublishers.ofString(${JSON.stringify(body)}))
      .build();
    System.out.println(HttpClient.newHttpClient().send(request,
      HttpResponse.BodyHandlers.ofString()).body());
  }
}`,
  PHP: `<?php
$client = curl_init('${url}');
curl_setopt_array($client, [
  CURLOPT_HTTPHEADER => [
    'Authorization: Bearer '.getenv('TOKENGATE_API_KEY'),
    'Content-Type: application/json'
  ],
  CURLOPT_POSTFIELDS => '${body}'
]);
curl_exec($client);`,
  "C#": `using System;
using System.Net.Http;
using System.Text;
using var client = new HttpClient();
client.DefaultRequestHeaders.Add("Authorization",
  "Bearer " + Environment.GetEnvironmentVariable("TOKENGATE_API_KEY"));
var content = new StringContent(${JSON.stringify(body)}, Encoding.UTF8, "application/json");
var result = await client.PostAsync("${url}", content);
Console.WriteLine(await result.Content.ReadAsStringAsync());`,
  Rust: `// reqwest with the blocking feature
fn main() -> Result<(), Box<dyn std::error::Error>> {
  let text = reqwest::blocking::Client::new()
    .post("${url}")
    .bearer_auth(std::env::var("TOKENGATE_API_KEY")?)
    .header("Content-Type", "application/json")
    .body(r#"${body}"#)
    .send()?.error_for_status()?.text()?;
  println!("{}", text);
  Ok(())
}`,
  Ruby: `require "net/http"
uri = URI("${url}")
response = Net::HTTP.post(uri, '${body}', {
  "Authorization" => "Bearer " + ENV.fetch("TOKENGATE_API_KEY"),
  "Content-Type" => "application/json"
})
puts response.body`,
};
