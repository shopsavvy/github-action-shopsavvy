import * as core from "@actions/core"
import * as github from "@actions/github"
import { ShopSavvyDataAPI } from "@shopsavvy/sdk"

async function run() {
  try {
    const apiKey = core.getInput("api-key", { required: true })
    const command = core.getInput("command", { required: true })
    const identifier = core.getInput("identifier")
    const query = core.getInput("query")
    const limit = parseInt(core.getInput("limit") || "10", 10)
    const days = parseInt(core.getInput("days") || "30", 10)
    const retailer = core.getInput("retailer") || undefined
    const commentOnPr = core.getInput("comment-on-pr") === "true"

    const client = new ShopSavvyDataAPI({ apiKey })

    let result: any
    let summary = ""

    switch (command) {
      case "search": {
        if (!query) {
          core.setFailed("'query' input is required for search command")
          return
        }
        result = await client.searchProducts(query, { limit })
        const products = result.data || []
        summary = `### ShopSavvy Search: "${query}"\n\n`
        if (products.length === 0) {
          summary += "No products found.\n"
        } else {
          summary += `| Product | Brand | Price |\n|---------|-------|-------|\n`
          for (const p of products) {
            const name = p.name || p.title || "—"
            const brand = p.brand || "—"
            const price = p.lowest_price != null ? `$${Number(p.lowest_price).toFixed(2)}` : "—"
            summary += `| ${name.slice(0, 60)} | ${brand} | ${price} |\n`
          }
          summary += `\n*${products.length} product(s) found*\n`
        }
        break
      }

      case "price": {
        if (!identifier) {
          core.setFailed("'identifier' input is required for price command")
          return
        }
        result = await client.getCurrentOffers(identifier, retailer ? { retailer } : undefined)
        const product = result.data?.[0] || result.data || {}
        const offers = product.offers || product.data || []
        const sorted = [...offers].sort((a: any, b: any) =>
          parseFloat(a.price ?? a.price_retailer ?? Infinity) - parseFloat(b.price ?? b.price_retailer ?? Infinity)
        )

        if (sorted.length > 0) {
          const lowest = sorted[0]
          const lowestPrice = parseFloat(lowest.price ?? lowest.price_retailer ?? 0)
          core.setOutput("lowest-price", lowestPrice.toFixed(2))
          core.setOutput("retailer", lowest.retailer || lowest.store || "")
          core.setOutput("offer-count", sorted.length.toString())
        }

        const productName = product.name || product.title || identifier
        summary = `### ShopSavvy Prices: ${productName}\n\n`
        if (sorted.length === 0) {
          summary += "No offers found.\n"
        } else {
          summary += `| Retailer | Price | Condition | Availability |\n|----------|-------|-----------|-------------|\n`
          for (const offer of sorted.slice(0, 20)) {
            const price = parseFloat(offer.price ?? offer.price_retailer ?? 0)
            const store = offer.retailer || offer.store || offer.merchant || "—"
            const condition = offer.condition || "—"
            const avail = offer.availability || (offer.in_stock ? "In Stock" : "—")
            summary += `| ${store} | $${price.toFixed(2)} | ${condition} | ${avail} |\n`
          }
          summary += `\n*${sorted.length} offer(s) found*\n`
        }
        break
      }

      case "history": {
        if (!identifier) {
          core.setFailed("'identifier' input is required for history command")
          return
        }
        const end = new Date()
        const start = new Date()
        start.setDate(start.getDate() - days)
        const startStr = start.toISOString().split("T")[0]
        const endStr = end.toISOString().split("T")[0]
        result = await client.getPriceHistory(identifier, startStr, endStr, retailer ? { retailer } : undefined)
        const product = result.data?.[0] || result.data || {}
        const history = product.history || product.price_history || product.data || []

        summary = `### ShopSavvy Price History: ${identifier} (${days} days)\n\n`
        if (history.length === 0) {
          summary += "No price history available.\n"
        } else {
          const prices = history.map((h: any) => parseFloat(h.price ?? h.price_retailer ?? h.min_price ?? 0)).filter((p: number) => p > 0)
          const min = Math.min(...prices)
          const max = Math.max(...prices)
          const avg = prices.reduce((a: number, b: number) => a + b, 0) / prices.length
          summary += `| Metric | Value |\n|--------|-------|\n`
          summary += `| Low | $${min.toFixed(2)} |\n`
          summary += `| High | $${max.toFixed(2)} |\n`
          summary += `| Average | $${avg.toFixed(2)} |\n`
          summary += `| Data Points | ${history.length} |\n`
        }
        break
      }

      case "deals": {
        result = await client.getDeals({ limit })
        const deals = result.data || []
        summary = `### ShopSavvy Deals\n\n`
        if (deals.length === 0) {
          summary += "No deals found.\n"
        } else {
          summary += `| Deal | Grade | Votes |\n|------|-------|-------|\n`
          for (const deal of deals) {
            const title = (deal.title || "—").slice(0, 80)
            const grade = deal.grade || "—"
            const votes = deal.votes != null ? (deal.votes > 0 ? `+${deal.votes}` : `${deal.votes}`) : "—"
            summary += `| ${title} | ${grade} | ${votes} |\n`
          }
          summary += `\n*${deals.length} deal(s)*\n`
        }
        break
      }

      default:
        core.setFailed(`Unknown command: ${command}. Use: search, price, history, deals`)
        return
    }

    core.setOutput("result", JSON.stringify(result))
    core.info(summary)

    // Post as PR comment if requested
    if (commentOnPr && github.context.payload.pull_request) {
      const token = process.env.GITHUB_TOKEN
      if (!token) {
        core.warning("GITHUB_TOKEN not set — skipping PR comment")
      } else {
        const octokit = github.getOctokit(token)
        await octokit.rest.issues.createComment({
          ...github.context.repo,
          issue_number: github.context.payload.pull_request.number,
          body: summary,
        })
        core.info("Posted results as PR comment")
      }
    }
  } catch (error: any) {
    core.setFailed(error.message || String(error))
  }
}

run()
