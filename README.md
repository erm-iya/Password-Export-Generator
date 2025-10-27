Account Report Generator
This script converts a simple CSV file of account credentials into three formatted reports: .csv, .txt, and .pptx. It automatically fetches each website's title from its URL to create a clean, alphabetized list.
⚠️ CRITICAL SECURITY WARNING
This script generates UNENCRYPTED, PLAIN-TEXT files containing your passwords. This is extremely insecure.
It is intended for quick, temporary organization, not for secure storage.
Always use a dedicated password manager.
Delete the output files immediately after use.
Requirements
You must have Python 3 and the following libraries installed:
pip install requests beautifulsoup4 tldextract python-pptx


Input CSV Format
Your input CSV (e.g., my_accounts.csv) must contain the following columns:
url
username
password
comment
tags
Example (my_accounts.csv):
url,username,password,comment,tags
[https://google.com](https://google.com),user@gmail.com,pass123,Main account,work
[https://github.com/my-user,my-user,gh_token_abc,Code,dev](https://github.com/my-user,my-user,gh_token_abc,Code,dev)
[https://some-other-site.net/login.php,another,more_pass,Old,media](https://some-other-site.net/login.php,another,more_pass,Old,media)


How to Run
Save the script as report_generator.py.
Open your terminal or command prompt.
Run the script, passing the path to your input CSV as the only argument:
python report_generator.py path/to/your/input.csv


Example:
python report_generator.py my_accounts.csv


Output
The script will process the URLs (this may take a moment) and then generate three new files in the same directory, named after your input file:
my_accounts_report.csv
my_accounts_report.txt
my_accounts_report.pptx
