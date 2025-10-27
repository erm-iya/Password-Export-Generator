import csv
import os
import sys
import argparse
from urllib.parse import urlparse

try:
    import requests
except ImportError:
    sys.exit("Error: 'requests' not found. Run: pip install requests")
try:
    from bs4 import BeautifulSoup
except ImportError:
    sys.exit("Error: 'beautifulsoup4' not found. Run: pip install beautifulsoup4")
try:
    import tldextract
except ImportError:
    sys.exit("Error: 'tldextract' not found. Run: pip install tldextract")
try:
    from pptx import Presentation
    from pptx.util import Inches, Pt
except ImportError:
    sys.exit("Error: 'python-pptx' not found. Run: pip install python-pptx")


def get_website_title(url):
    try:
        parsed_url = urlparse(url)
        main_url = f"{parsed_url.scheme}://{parsed_url.netloc}"
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.36"
        }
        response = requests.get(main_url, headers=headers, timeout=5)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, "html.parser")
        if soup.title and soup.title.string:
            title = soup.title.string.strip()
            return title.replace("\n", " ").replace("\r", "")
    except Exception:
        pass
    try:
        extract = tldextract.extract(url)
        return extract.domain.capitalize()
    except Exception:
        return "Unknown"


def process_data(input_csv):
    data = []
    required_cols = ["url", "username", "password", "comment", "tags"]
    try:
        with open(input_csv, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            if not all(col in reader.fieldnames for col in required_cols):
                print(
                    f"Error: CSV must have columns: {', '.join(required_cols)}",
                    file=sys.stderr,
                )
                return None
            print("Starting to process URLs...")
            rows = list(reader)
            total = len(rows)
            for i, row in enumerate(rows):
                url = row["url"]
                if not url:
                    continue
                print(f"  Processing [{i+1}/{total}]: {url}")
                name = get_website_title(url)
                data.append(
                    {
                        "name": name,
                        "url": url,
                        "username": row["username"],
                        "password": row["password"],
                        "comment": row["comment"],
                        "tags": row["tags"],
                    }
                )
    except FileNotFoundError:
        print(f"Error: Input file not found at '{input_csv}'", file=sys.stderr)
        return None
    except Exception as e:
        print(f"Error reading CSV file: {e}", file=sys.stderr)
        return None
    print("...Finished processing URLs.")
    return sorted(data, key=lambda x: x["name"].lower())


def create_csv_report(sorted_data, filename):
    headers = ["name", "url", "username", "password", "comment", "tags"]
    try:
        with open(filename, mode="w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=headers)
            writer.writeheader()
            writer.writerows(sorted_data)
    except Exception as e:
        print(f"Error creating CSV file '{filename}': {e}", file=sys.stderr)


def create_txt_report(sorted_data, filename):
    headers = {
        "name": "Name",
        "url": "URL",
        "username": "Username",
        "password": "Password",
        "comment": "Comment",
        "tags": "Tags",
    }
    col_widths = {k: len(v) for k, v in headers.items()}
    for row in sorted_data:
        for key in headers:
            col_widths[key] = max(col_widths[key], len(str(row.get(key, ""))))
    try:
        with open(filename, mode="w", encoding="utf-8") as f:
            h_parts = [f"{headers[k]:<{col_widths[k]}}" for k in headers]
            f.write("  ".join(h_parts) + "\n")
            s_parts = [f"{'-' * col_widths[k]}" for k in headers]
            f.write("  ".join(s_parts) + "\n")
            for row in sorted_data:
                r_parts = [f"{str(row.get(k, '')):<{col_widths[k]}}" for k in headers]
                f.write("  ".join(r_parts) + "\n")
    except Exception as e:
        print(f"Error creating TXT file '{filename}': {e}", file=sys.stderr)


def create_pptx_report(sorted_data, filename):
    try:
        prs = Presentation()
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        rows, cols = len(sorted_data) + 1, 6
        table = slide.shapes.add_table(
            rows, cols, Inches(0.25), Inches(0.5), Inches(9.5), Inches(0.8) * rows
        ).table
        table.columns[0].width = Inches(1.5)
        table.columns[1].width = Inches(2.5)
        table.columns[2].width = Inches(1.5)
        table.columns[3].width = Inches(1.5)
        table.columns[4].width = Inches(1.5)
        table.columns[5].width = Inches(1.0)
        headers = ["Name", "URL", "Username", "Password", "Comment", "Tags"]
        for i, header in enumerate(headers):
            cell = table.cell(0, i)
            cell.text = header
            p = cell.text_frame.paragraphs[0]
            p.font.bold = True
            p.font.size = Pt(10)
        for r, row_data in enumerate(sorted_data):
            table.cell(r + 1, 0).text = str(row_data["name"])
            table.cell(r + 1, 1).text = str(row_data["url"])
            table.cell(r + 1, 2).text = str(row_data["username"])
            table.cell(r + 1, 3).text = str(row_data["password"])
            table.cell(r + 1, 4).text = str(row_data["comment"])
            table.cell(r + 1, 5).text = str(row_data["tags"])
            for i in range(cols):
                table.cell(r + 1, i).text_frame.paragraphs[0].font.size = Pt(9)
        prs.save(filename)
    except Exception as e:
        print(f"Error creating PPTX file '{filename}': {e}", file=sys.stderr)


def main():
    print("=" * 80 + "\n!!! CRITICAL SECURITY WARNING !!!")
    print("This script creates UNENCRYPTED files with your passwords in plain text.")
    print("USE A PASSWORD MANAGER INSTEAD for real security.\n" + "=" * 80 + "\n")
    parser = argparse.ArgumentParser(
        description="Generate account reports from a CSV file."
    )
    parser.add_argument("input_file", help="Path to the input .csv file.")
    args = parser.parse_args()
    if not os.path.exists(args.input_file):
        print(f"Error: Input file not found at '{args.input_file}'", file=sys.stderr)
        sys.exit(1)
    base_name = os.path.splitext(args.input_file)[0]
    output_csv = f"{base_name}_report.csv"
    output_txt = f"{base_name}_report.txt"
    output_pptx = f"{base_name}_report.pptx"
    data = process_data(args.input_file)
    if data:
        print(f"Data processed. Found {len(data)} accounts.")
        print(f"Creating CSV report: {output_csv}...")
        create_csv_report(data, output_csv)
        print(f"Creating TXT report: {output_txt}...")
        create_txt_report(data, output_txt)
        print(f"Creating PPTX report: {output_pptx}...")
        create_pptx_report(data, output_pptx)
        print("\n--- Success! ---")
        print(f"Generated: {output_csv}, {output_txt}, {output_pptx}")
        print("\nREMINDER: Keep these files secure and delete them when finished!")
    else:
        print("No data processed. Check input file.", file=sys.stderr)


if __name__ == "__main__":
    main()
