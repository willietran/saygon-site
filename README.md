# saygon.app

The website of the iPhone app Saygon. The source is the folder `Site` of the app's repository. GitHub Pages shows the
copy in `willietran/saygon-site`. To publish a change, commit it and run this in the app's repository:

```
git clone https://github.com/willietran/saygon-site.git /tmp/saygon-site
git -C /tmp/saygon-site rm -rq .
git archive HEAD:Site | tar -x -C /tmp/saygon-site
git -C /tmp/saygon-site add -A && git -C /tmp/saygon-site commit -m "Update the website" && git -C /tmp/saygon-site push
```

The tag `first-version` there is the page from before the text was written again.
