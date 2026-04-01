# ShopSavvy Price Check Action

A GitHub Action that checks product prices across retailers using ShopSavvy. Compare prices, track history, discover deals — right in your CI/CD workflow.

## Usage

### Check prices for a product

```yaml
- uses: shopsavvy/github-action-shopsavvy@v1
  with:
    api-key: ${{ secrets.SHOPSAVVY_API_KEY }}
    command: price
    identifier: B0D1XD1ZV3
```

### Search for products

```yaml
- uses: shopsavvy/github-action-shopsavvy@v1
  with:
    api-key: ${{ secrets.SHOPSAVVY_API_KEY }}
    command: search
    query: "AirPods Pro"
    limit: 5
```

### Price history report

```yaml
- uses: shopsavvy/github-action-shopsavvy@v1
  with:
    api-key: ${{ secrets.SHOPSAVVY_API_KEY }}
    command: history
    identifier: B0D1XD1ZV3
    days: 90
```

### Post results as PR comment

```yaml
- uses: shopsavvy/github-action-shopsavvy@v1
  with:
    api-key: ${{ secrets.SHOPSAVVY_API_KEY }}
    command: price
    identifier: B0D1XD1ZV3
    comment-on-pr: true
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

### Use outputs in subsequent steps

```yaml
- id: price-check
  uses: shopsavvy/github-action-shopsavvy@v1
  with:
    api-key: ${{ secrets.SHOPSAVVY_API_KEY }}
    command: price
    identifier: B0D1XD1ZV3

- run: echo "Lowest price is ${{ steps.price-check.outputs.lowest-price }} at ${{ steps.price-check.outputs.retailer }}"
```

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `api-key` | ShopSavvy Data API key | Yes | — |
| `command` | Command: `search`, `price`, `history`, `deals` | Yes | `price` |
| `identifier` | Product identifier (ASIN, barcode, URL) | For price/history | — |
| `query` | Search query | For search | — |
| `limit` | Max results | No | `10` |
| `days` | Days of history | No | `30` |
| `retailer` | Filter by retailer | No | — |
| `comment-on-pr` | Post as PR comment | No | `false` |

## Outputs

| Output | Description |
|--------|-------------|
| `result` | Full JSON response |
| `lowest-price` | Lowest price found (price command) |
| `retailer` | Retailer with lowest price |
| `offer-count` | Number of offers |

## Example Workflows

### Daily price monitoring

```yaml
name: Daily Price Check
on:
  schedule:
    - cron: '0 9 * * *'

jobs:
  check-prices:
    runs-on: ubuntu-latest
    steps:
      - uses: shopsavvy/github-action-shopsavvy@v1
        id: check
        with:
          api-key: ${{ secrets.SHOPSAVVY_API_KEY }}
          command: price
          identifier: B0D1XD1ZV3

      - run: echo "Current lowest price is ${{ steps.check.outputs.lowest-price }}"
```

### Competitor price report on PR

```yaml
name: Price Report
on: pull_request

jobs:
  price-report:
    runs-on: ubuntu-latest
    steps:
      - uses: shopsavvy/github-action-shopsavvy@v1
        with:
          api-key: ${{ secrets.SHOPSAVVY_API_KEY }}
          command: price
          identifier: B0D1XD1ZV3
          comment-on-pr: true
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

## Getting an API Key

1. Go to [shopsavvy.com/data](https://shopsavvy.com/data)
2. Create an account and get your API key
3. Add it as a repository secret named `SHOPSAVVY_API_KEY`

## License

MIT
