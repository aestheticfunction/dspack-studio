# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-p2b.spec.ts >> Spinner and Skeleton accessibility, 0.9.1 and 1.0 >> 0.9.1: one name on the status element, Loading by default, hidden where asked; no duplicate announcement
- Location: e2e/composer-p2b.spec.ts:493:5

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: getByTestId('app-bar')
Expected: "true"
Error: element(s) not found

Call log:
  - Expect "toHaveAttribute" with timeout 5000ms
  - waiting for getByTestId('app-bar')

```

```yaml
- alert
```

```
Error: write EPIPE
```