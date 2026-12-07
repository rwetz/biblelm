# Offline retrieval benchmark

Run with `node scripts/bench/retrieval.ts` after building the data and caching
the embedding model with `pnpm data:embed`. The run uses only local assets and
reuses the app's exact search, topic voting and reciprocal rank fusion.
Semantic search scores the same quantized index and filters to passages
available in the requested translation and enabled shelves. The comparison
reuses the historical questions with standard binary nDCG and adds seven
separate examples. The old Jev comparison remains in [shadow.md](shadow.md).

Recall measures the fraction of labelled verses retrieved. Unlabelled verses
can be useful results. OpenBible votes and human labels may favor the same
commonly cited verses, and the held-out set is too small for deployment
decisions. The model does not change the app's search ranking.

## Historical questions (30 queries)

| Method | Mean recall@20 | Mean nDCG@10 | Queries with no label in top 20 |
|---|---:|---:|---:|
| Exact | 0.000 | 0.000 | 30 |
| Semantic | 0.152 | 0.133 | 7 |
| Topic votes | 0.457 | 0.438 | 0 |
| Meaning fusion | 0.405 | 0.369 | 0 |

| Query | Methods that missed all labels |
|---|---|
| how can I be forgiven | Exact |
| what does God say about worry | Exact, Semantic |
| how do I resist temptation | Exact |
| why does God allow suffering | Exact, Semantic |
| how should I pray | Exact |
| what is faith | Exact |
| how to deal with anger | Exact |
| what happens after death | Exact |
| how do I find peace | Exact |
| is it wrong to lie | Exact, Semantic |
| how should husbands treat their wives | Exact |
| what does the Bible say about money | Exact |
| how can I be saved | Exact |
| what is love | Exact |
| how do I overcome fear | Exact, Semantic |
| why should I forgive others | Exact |
| what is the purpose of my life | Exact, Semantic |
| how should I treat my enemies | Exact |
| what does God say about pride | Exact |
| how do I stay pure | Exact |
| what is the Holy Spirit | Exact |
| how can I be content | Exact |
| what does the Bible say about loneliness | Exact, Semantic |
| why did Jesus die | Exact |
| how should I raise children | Exact |
| what does God say about laziness | Exact, Semantic |
| how do I know God's will | Exact |
| is drinking alcohol a sin | Exact |
| how do I grieve someone I lost | Exact |
| what is grace | Exact |

## Held-out examples (7 queries)

| Method | Mean recall@20 | Mean nDCG@10 | Queries with no label in top 20 |
|---|---:|---:|---:|
| Exact | 0.143 | 0.143 | 6 |
| Semantic | 0.218 | 0.169 | 3 |
| Topic votes | 0.031 | 0.000 | 5 |
| Meaning fusion | 0.112 | 0.174 | 4 |

| Query | Methods that missed all labels |
|---|---|
| breath enters the valley of bones | Exact |
| the first murder between brothers | Exact, Topic votes, Meaning fusion |
| a woman hides the spies under flax | Exact |
| what shall we say then shall we continue in sin | Exact, Topic votes |
| meaningless | Exact, Semantic, Topic votes, Meaning fusion |
| John 11:35 | Semantic, Topic votes, Meaning fusion |
| a widow beheads the general | Exact, Semantic, Topic votes, Meaning fusion |
