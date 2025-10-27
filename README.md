# Password-Export-Generator
Account Report Generator

This Python script processes a CSV file of account credentials. It automatically fetches the title of each website (e.g., "Google" from "https://google.com") and then generates three sorted report files based on this data:

_report.csv (A new, sorted CSV)

_report.txt (A formatted plain-text table)

_report.pptx (A PowerPoint slide with a table)

⚠️ Critical Security Warning

This script generates UNENCRYPTED files (.csv, .txt, .pptx) that contain your usernames and passwords in plain text.

DO NOT upload these generated report files to GitHub or share them publicly.

Use this script only for temporary, local data processing.

For actual password management, please use a dedicated, secure password manager.

Installation

This script relies on several external Python libraries.

It is recommended to create a requirements.txt file with the following content:

requests
beautifulsoup4
tldextract
python-pptx


You can then install all dependencies at once using pip:

pip install -r requirements.txt


Alternatively, you can install them manually:

pip install requests beautifulsoup4 tldextract python-pptx


Input CSV Format

Your input .csv file must contain the following columns:

url

username

password

comment

tags

Example (my_accounts.csv):

url,username,password,comment,tags
[https://google.com](https://google.com),my_email@gmail.com,MyP@ss123,Main account,work
[https://github.com/my-user,my-user,AnotherPass!,For](https://github.com/my-user,my-user,AnotherPass!,For) projects,dev


Usage

Run the script from your terminal, passing the path to your input CSV file as the only argument.

python generate_reports.py path/to/my_accounts.csv


The script will process the URLs (this may take a few moments) and create the three report files in the same directory as your input file.

Example Output:

path/to/my_accounts_report.csv

path/to/my_accounts_report.txt

path/to/my_accounts_report.pptx
