from langchain.tools import tool
import requests
from bs4 import BeautifulSoup
from tavily import TavilyClient
import os
from dotenv import load_dotenv
from rich import print
load_dotenv()

tavily = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))

@tool
def web_search(query:str)->str:
  """
  Search the web for the recent and reliable information on a topic . Returns Titles,URLs and Snippets
  """
  results = tavily.search(query=query,max_results=5)

  out = []
  
  for r in results['results']:
    out.append(
      f"Title:{r['title']}\nURL:{r['url']}\nSnippet:{r['content'][:300]}\n"
    )
  return "\n----\n".join(out)


@tool
def scrape_url(url: str) -> str:
    """Scrape and return clean text content from a given URL for deeper reading."""
    # Remove r.jina.ai wrapper if the model accidentally adds it
    clean_url = url.strip()
    for prefix in ("https://r.jina.ai/", "http://r.jina.ai/"):
        if clean_url.startswith(prefix):
            clean_url = clean_url[len(prefix):]

    try:
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/122.0.0.0 Safari/537.36"
            )
        }
        resp = requests.get(clean_url, timeout=15, headers=headers)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "html.parser")
        for tag in soup(["script", "style", "nav", "footer"]):
            tag.decompose()
        text = soup.get_text(separator=" ", strip=True)[:3000]
        if text:
            return text
    except Exception:
        pass

    # Fallback: use Tavily extract if direct scraping timed out or was blocked
    try:
        extracted = tavily.extract(urls=[clean_url])
        results = extracted.get("results", [])
        if results and results[0].get("raw_content"):
            return results[0]["raw_content"][:3000]
    except Exception as e:
        return f"Could not scrape URL ({clean_url}): {str(e)}"

    return f"Could not scrape URL ({clean_url}): no readable content returned."
      
if __name__ == "__main__":
    print(scrape_url.invoke("https://www.hindustantimes.com/india-news"))