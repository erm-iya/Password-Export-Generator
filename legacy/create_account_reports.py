import csv
import os
import sys
import argparse
from urllib.parse import urlparse
import requests
from bs4 import BeautifulSoup
import tldextract
from pptx import Presentation
from pptx.util import Inches, Pt

def get_website_title(url):
    try:
        parsed_url = urlparse(url)
        main_url = f"{parsed_url.scheme}://{parsed_url.netloc}"
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.36'}
        response = requests.get(main_url, headers=headers, timeout=5)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, 'html.parser')
        if soup.title and soup.title.string:
            title = soup.title.string.strip().replace('\n', ' ').replace('\r', '')
            return title
    except Exception:
        pass
    try:
        return tldextract.extract(url).domain.capitalize()
    except Exception:
        return "Unknown"

def process_data(input_csv):
    data = []
    required_cols = ['url', 'username', 'password', 'comment', 'tags']
    try:
        with open(input_csv, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            if not all(col in reader.fieldnames for col in required_cols):
                print(f"Error: Input CSV must have columns: {', '.join(required_cols)}", file=sys.stderr)
                return None
            
            print("Starting to process URLs. This may take a while...")
            for row in reader:
                url = row['url']
                if not url:
                    continue
                name = get_website_title(url)
                data.append({
                    'name': name,
                    'url': url,
                    'username': row['username'],
                    'password': row['password'],
                    'comment': row['comment'],
                    'tags': row['tags']
                })
    except FileNotFoundError:
        print(f"Error: Input file not found at '{input_csv}'", file=sys.stderr)
        return None
    except Exception as e:
        print(f"Error reading CSV file: {e}", file=sys.stderr)
        return None
    print("...Finished processing URLs.")
    return sorted(data, key=lambda x: x['name'].lower())

def create_csv_report(sorted_data, filename):
    headers = ['name', 'url', 'username', 'password', 'comment', 'tags']
    try:
        with open(filename, mode='w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=headers)
            writer.writeheader()
            writer.writerows(sorted_data)
    except Exception as e:
        print(f"Error creating CSV file '{filename}': {e}", file=sys.stderr)

def create_txt_report(sorted_data, filename):
    headers = {'name': 'Name', 'url': 'URL', 'username': 'Username', 'password': 'Password', 'comment': 'Comment', 'tags': 'Tags'}
    col_widths = {key: len(value) for key, value in headers.items()}
    for row in sorted_data:
        for key in headers:
            col_widths[key] = max(col_widths[key], len(str(row.get(key, ''))))
    try:
        with open(filename, mode='w', encoding='utf-8') as f:
            header_str_parts = [f"{headers[key]:<{col_widths[key]}}" for key in headers]
            f.write("  ".join(header_str_parts) + "\n")
            separator_parts = [f"{'-' * col_widths[key]}" for key in headers]
            f.write("  ".join(separator_parts) + "\n")
            for row in sorted_data:
                row_str_parts = [f"{str(row.get(key, '')):<{col_widths[key]}}" for key in headers]
                f.write("  ".join(row_str_parts) + "\n")
    except Exception as e:
        print(f"Error creating TXT file '{filename}': {e}", file=sys.stderr)

def create_pptx_report(sorted_data, filename):
    try:
        prs = Presentation()
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        rows, cols = len(sorted_data) + 1, 6
        left, top, width = Inches(0.25), Inches(0.5), Inches(9.5)
        height = Inches(0.8) * rows
        table = slide.shapes.add_table(rows, cols, left, top, width, height).table
        table.columns[0].width = Inches(1.5)
        table.columns[1].width = Inches(2.5)
        table.columns[2].width = Inches(1.5)
        table.columns[3].width = Inches(1.5)
        table.columns[4].width = Inches(1.5)
        table.columns[5].width = Inches(1.0)
        headers = ['Name', 'URL', 'Username', 'Password', 'Comment', 'Tags']
        for i, header in enumerate(headers):
            cell = table.cell(0, i)
            cell.text = header
            cell.text_frame.paragraphs[0].font.bold = True
            cell.text_frame.paragraphs[0].font.size = Pt(10)
        for r_idx, row_data in enumerate(sorted_data):
            keys = ['name', 'url', 'username', 'password', 'comment', 'tags']
            for c_idx, key in enumerate(keys):
                cell = table.cell(r_idx + 1, c_idx)
                cell.text = str(row_data.get(key, ''))
                cell.text_frame.paragraphs[0].font.size = Pt(9)
        prs.save(filename)
    except Exception as e:
        print(f"Error creating PPTX file '{filename}': {e}", file=sys.stderr)

def main():
    print("=" * 80)
    print("!!! CRITICAL SECURITY WARNING !!!")
    print("This script creates UNENCRYPTED files with your passwords in plain text.")
    print("USE A PASSWORD MANAGER INSTEAD for real security.")
    print("=" * 80 + "\n")
    
    parser = argparse.ArgumentParser(description="Generate account reports from a CSV file.")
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
        print("Generated the following files:")
        print(f"- {output_csv}\n- {output_txt}\n- {output_pptx}")
        print("\nREMINDER: Keep these files secure and delete them when finished!")
    else:
        print("No data was processed. Check your input file.", file=sys.stderr)

if __name__ == "__main__":
    main()
