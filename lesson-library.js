window.LESSON_LIBRARY = (() => {
  const topic = (definition, flow, example, code, pitfall, interview) =>
    ({ definition, flow, example, code, pitfall, interview });
  const tech = (overview, role, topics) => ({ overview, role, topics });

  return {
    sql: tech(
      'SQL is the core language for expressing data transformations, joins, filters, aggregates, and correctness rules. A good SQL answer starts with the expected row grain, then explains the logical query order and validates row counts.',
      'Source tables -> filter/join -> aggregate/window -> validate -> publish',
      {
        'Query fundamentals': topic(
          'Query fundamentals describes the logical order in which SQL processes clauses: FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, and LIMIT.',
          '1) Choose source tables. 2) Filter rows. 3) Group rows. 4) Apply aggregate filters. 5) Produce selected columns. 6) Sort and limit.',
          'A paid-orders report filters status before grouping, groups by customer, sums amount, filters totals over 100, and sorts descending.',
          `SELECT customer_id, SUM(order_amount) AS total
FROM orders
WHERE order_status = 'paid'
GROUP BY customer_id
HAVING SUM(order_amount) > 100
ORDER BY total DESC;`,
          'WHERE cannot reference a SELECT alias because SELECT is evaluated later. Also, filtering before grouping is different from filtering after grouping.',
          'Describe logical order, explain WHERE versus HAVING, and state the output grain.'
        ),
        'Joins': topic(
          'A join combines rows from two relations using a condition. The join type decides whether unmatched rows remain and whether a key is preserved.',
          '1) Define the left and right grain. 2) Choose join type. 3) Define key equality. 4) Check duplicate keys. 5) Check output row count.',
          'A left join keeps every customer; a customer with no order receives NULL order fields.',
          `SELECT c.customer_id, c.customer_name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id;`,
          'Duplicate join keys multiply rows. A right-table predicate in WHERE can silently convert a LEFT JOIN to an INNER JOIN.',
          'Explain INNER, LEFT, RIGHT, FULL, and how duplicate keys change the row count.'
        ),
        'CTEs and subqueries': topic(
          'A CTE names an intermediate result with WITH. It makes a multi-step query easier to read and reuse; a subquery embeds a result directly.',
          '1) Define the intermediate result. 2) Name it. 3) Reference it. 4) Add final filters or ranking.',
          'A daily_sales CTE aggregates revenue by date, then the outer query filters only high-revenue dates.',
          `WITH daily_sales AS (
  SELECT DATE(ordered_at) AS day,
         SUM(order_amount) AS revenue
  FROM orders GROUP BY DATE(ordered_at)
)
SELECT * FROM daily_sales WHERE revenue > 1000;`,
          'A CTE does not automatically improve performance or force materialization. Correlated subqueries can execute once per outer row.',
          'Explain why CTEs improve readability and when a join or window function is preferable.'
        ),
        'Window functions': topic(
          'Window functions calculate a value over related rows without collapsing those rows. PARTITION BY creates groups, and ORDER BY defines the sequence.',
          '1) Define the partition. 2) Define order. 3) Choose ROW_NUMBER/RANK/DENSE_RANK/LAG. 4) Filter the window result in a CTE.',
          'DENSE_RANK gives each department a rank by salary while keeping every employee row.',
          `SELECT department, employee_name, salary,
       DENSE_RANK() OVER (
         PARTITION BY department
         ORDER BY salary DESC
       ) AS salary_rank
FROM employees;`,
          'Window functions cannot be used in WHERE directly. Decide whether ties should produce gaps or exactly one winner.',
          'Compare ROW_NUMBER, RANK, and DENSE_RANK with a tied-salary example.'
        ),
        'Aggregation and NULL handling': topic(
          'Aggregation collapses rows into summaries. NULL means unknown, so COUNT(column), SUM, and comparisons require deliberate policies.',
          '1) Define the grain. 2) Choose aggregate. 3) Decide NULL behavior. 4) Apply COALESCE or IS NULL. 5) Verify counts.',
          'COUNT(*) counts every row, COUNT(email) counts non-NULL emails, and COALESCE makes a missing sum zero only when zero is correct.',
          `SELECT COUNT(*) AS all_rows,
       COUNT(customer_id) AS customers_present,
       COALESCE(SUM(order_amount), 0) AS revenue
FROM orders;`,
          'NULL never equals NULL. Zero and unknown are not interchangeable; COALESCE can hide a data-quality problem.',
          'Explain COUNT(*) versus COUNT(column), and describe a deliberate NULL policy.'
        ),
        'Indexes and query plans': topic(
          'An index provides a faster lookup path but adds storage and write cost. EXPLAIN reveals the plan the optimizer selected.',
          '1) Reproduce slow SQL. 2) Read EXPLAIN. 3) Check scans, joins, sorts, and estimates. 4) Change one thing. 5) Benchmark.',
          'An index on ordered_at can help a date-range filter, but the optimizer may still choose a scan when most rows match.',
          `CREATE INDEX idx_orders_ordered_at
ON orders(ordered_at);

EXPLAIN
SELECT * FROM orders
WHERE ordered_at >= DATE('2026-01-01');`,
          'An index is not always used. Functions on indexed columns, poor selectivity, and stale statistics can defeat it.',
          'Describe a plan-driven investigation and explain the cost of indexes.'
        ),
        'Transactions and ACID': topic(
          'A transaction groups changes into one all-or-nothing unit. ACID means atomicity, consistency, isolation, and durability.',
          '1) Begin. 2) Perform related writes. 3) Validate invariants. 4) Commit or rollback.',
          'A transfer debits one account and credits another; both changes commit together.',
          `BEGIN;
UPDATE accounts SET balance = balance - 50 WHERE account_id = 1;
UPDATE accounts SET balance = balance + 50 WHERE account_id = 2;
COMMIT;`,
          'A retry can apply a non-idempotent transaction twice. Isolation level affects concurrency anomalies.',
          'Explain atomicity, rollback, and the trade-off between isolation and concurrency.'
        ),
        'Set operations and deduplication': topic(
          'Set operations combine result sets. UNION removes duplicates, UNION ALL preserves them. Deduplication usually ranks records by business key and freshness.',
          '1) Define the business key. 2) Define newest/tie-break rule. 3) Rank. 4) Keep row 1. 5) Verify count.',
          'ROW_NUMBER keeps the newest customer record and uses sequence_id to make equal timestamps deterministic.',
          `WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY customer_id
    ORDER BY updated_at DESC, sequence_id DESC
  ) AS row_num
  FROM staging_customers
)
SELECT customer_id, email
FROM ranked WHERE row_num = 1;`,
          'Without a deterministic tie-breaker, the winner can vary. UNION is slower than UNION ALL because it removes duplicates.',
          'Explain UNION versus UNION ALL and a deterministic deduplication query.'
        )
      }
    ),
    python: tech(
      'Python is used to build transformations, validations, API clients, testable functions, and streaming scripts. Strong Python answers connect data structures, memory behavior, failure handling, and testability.',
      'Input -> parse/validate -> transform -> write -> test/retry',
      {
        'Core data structures': topic(
          'Lists preserve order, tuples are immutable records, sets provide uniqueness/membership, and dictionaries map keys to values.',
          '1) Identify access pattern. 2) Choose structure. 3) Transform. 4) Check complexity.',
          'A dictionary aggregates order amounts by customer id while a list preserves input order.',
          `totals = {}
for order in orders:
    key = order["customer_id"]
    totals[key] = totals.get(key, 0) + order["amount"]`,
          'Using a list for membership checks is O(n). A dictionary requires hashable keys and may lose insertion order assumptions.',
          'Compare list, tuple, set, and dict using a concrete access pattern.'
        ),
        'Generators and iterators': topic(
          'A generator yields values one at a time and keeps only the current state, making it suitable for bounded-memory processing.',
          '1) Define yield point. 2) Iterate source. 3) Transform one record. 4) Yield result.',
          'A file reader yields one parsed row at a time instead of loading the full file.',
          `def read_rows(path):
    with open(path, encoding="utf-8") as file:
        for line in file:
            yield line.rstrip().split(",")`,
          'A generator is single-pass. The example is not a complete CSV parser for quoted commas or embedded newlines.',
          'Explain lazy evaluation and why a generator helps with a 50 GB file.'
        ),
        'File formats': topic(
          'CSV is row-oriented and untyped, JSON is flexible/nested, and Parquet is typed and columnar. Format choice depends on schema, read pattern, compression, and evolution.',
          '1) Identify read/write pattern. 2) Define schema. 3) Choose format. 4) Validate compatibility.',
          'CSV is convenient for interchange; Parquet is better for repeated analytical reads of selected columns.',
          `import csv
with open("orders.csv", newline="") as file:
    for row in csv.DictReader(file):
        process(row)`,
          'CSV cannot express strong types reliably. JSON is expensive to scan. Parquet requires schema evolution discipline.',
          'Compare CSV, JSON, and Parquet using a real read pattern.'
        ),
        'pandas and data cleaning': topic(
          'pandas provides DataFrames for filtering, joining, grouping, pivoting, and cleaning. It is in-memory and must be used with explicit schema and NULL policies.',
          '1) Inspect schema. 2) Normalize types. 3) Handle missing values. 4) Deduplicate. 5) Validate counts.',
          'A cleaning step converts amount to numeric, fills missing values only when justified, and keeps the latest order record.',
          `clean = (
    df.assign(amount=lambda x: pd.to_numeric(x["amount"], errors="coerce"))
      .drop_duplicates(subset=["order_id"], keep="last")
)`,
          'A fillna(0) can change meaning. A DataFrame may not fit memory; chunk or move to DuckDB/Spark.',
          'Explain how you would clean mixed types and validate duplicates.'
        ),
        'APIs and retries': topic(
          'A reliable API client uses timeouts, pagination, rate-limit handling, bounded backoff, and idempotent writes.',
          '1) Request with timeout. 2) Handle status. 3) Retry transient failures. 4) Paginate. 5) Checkpoint safely.',
          'A client retries 429/5xx with exponential backoff and records the next page token after a successful write.',
          `for attempt in range(5):
    response = requests.get(url, timeout=20)
    if response.status_code in (429, 500, 502, 503):
        time.sleep(2 ** attempt)
        continue
    response.raise_for_status()
    break`,
          'Retrying permanent 4xx errors is wasteful. Retrying without an idempotency key can duplicate writes.',
          'Explain retry classification, jitter, pagination, and checkpointing.'
        ),
        'Testing, logging and errors': topic(
          'Testing proves transformation behavior. Logging records run context and counts. Specific exceptions make failures actionable.',
          '1) Isolate pure function. 2) Create small fixtures. 3) Test normal/edge cases. 4) Log context. 5) Fail clearly.',
          'A unit test verifies normalization for whitespace and case without network or database setup.',
          `def normalize_email(value):
    return value.strip().lower()

def test_normalize_email():
    assert normalize_email(" A@EXAMPLE.COM ") == "a@example.com"`,
          'Print statements lack structure. Catching broad exceptions hides failure details.',
          'Describe a unit test, an integration test, and useful log fields.'
        ),
        'Environments and packaging': topic(
          'Virtual environments, pinned dependencies, configuration, and packaging make a pipeline reproducible across machines.',
          '1) Create environment. 2) Pin dependencies. 3) Externalize config. 4) Build/test. 5) Deploy same artifact.',
          'A required database URL is read from an environment variable and validated at startup.',
          `import os
database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise RuntimeError("DATABASE_URL is required")`,
          'Secrets should never be committed or baked into source. Floating dependency versions can change behavior.',
          'Explain reproducibility, dependency locking, and secret handling.'
        )
      }
    ),
    linux: tech(
      'Linux and Git are the operational foundation for pipelines: files, permissions, processes, shell automation, schedules, SSH, and version control.',
      'Command -> pipe -> process -> log -> schedule -> version',
      {
        'Files and permissions': topic(
          'Permissions define who can read, write, or execute a file. Pipes connect command output to another command.',
          '1) Inspect ls -l. 2) Read permission bits. 3) Change chmod/chown. 4) Verify.',
          'Use find and du to locate large files before cleanup.',
          `find . -type f -printf '%s %p\\n' | sort -nr | head`,
          'Changing permissions recursively can expose secrets or remove required access. Never assume root is correct.',
          'Explain rwx permissions and how to find large files safely.'
        ),
        'Text processing': topic(
          'grep filters lines, awk extracts fields, sort orders, uniq counts, and pipes combine them into a report.',
          '1) Filter. 2) Extract field. 3) Sort. 4) Count. 5) Rank.',
          'A log pipeline extracts the fifth field from ERROR lines and reports the most frequent values.',
          `grep ERROR app.log |
awk '{print $5}' |
sort | uniq -c | sort -nr | head`,
          'Field positions depend on the actual log format. Quoting and locale can change sort behavior.',
          'Walk through the pipeline left to right and explain each command.'
        ),
        'Shell scripting': topic(
          'A shell script automates repeated work. Strict mode and explicit exit checks make failures visible.',
          '1) Set strict mode. 2) Quote variables. 3) Validate inputs. 4) Run command. 5) Check exit code.',
          'A script fails immediately if a required file or command is missing.',
          `#!/usr/bin/env bash
set -euo pipefail
\${1:?input path required}
[[ -f "$input" ]] || exit 1
python "$input"`,
          'Unquoted variables can split or glob. set -e does not catch every failure in a pipeline without pipefail.',
          'Explain set -euo pipefail and why variables should be quoted.'
        ),
        'Cron and processes': topic(
          'Cron schedules commands using time fields. Process tools show CPU/memory and allow controlled termination.',
          '1) Define schedule. 2) Redirect logs. 3) Use absolute paths. 4) Monitor exit status.',
          'A nightly job runs at 02:30 and writes stdout/stderr to a log.',
          `30 2 * * * /usr/bin/python /opt/app/etl.py >> /var/log/etl.log 2>&1`,
          'Cron has a minimal environment. A job that works manually may fail because PATH or secrets differ.',
          'Explain cron fields and how you would know a scheduled job failed.'
        ),
        'SSH and environment': topic(
          'SSH provides secure remote access. Environment variables carry configuration, while secrets should be managed and not committed.',
          '1) Authenticate. 2) Validate host. 3) Set environment. 4) Copy/run. 5) Rotate secrets.',
          'A deploy uses SSH keys and an environment variable for a database URL.',
          `export DATABASE_URL='...'
ssh -i ~/.ssh/deploy_key user@host
scp file.csv user@host:/data/`,
          'Never put secrets in shell history or a committed .env. Long-lived keys are a high-risk credential.',
          'Explain key authentication, environment variables, and secret handling.'
        ),
        'Git workflow': topic(
          'Git records changes and supports review. A branch/commit/pull-request workflow keeps pipeline changes traceable.',
          '1) Branch. 2) Commit focused change. 3) Push. 4) Review. 5) Merge.',
          'A pipeline fix is committed on a feature branch and reviewed before merge.',
          `git switch -c fix-orders
git add etl/orders.py
git commit -m "fix order deduplication"
git push -u origin fix-orders`,
          'Rebase shared branches rewrites history. Large commits hide the reason for a change.',
          'Compare merge and rebase and explain a safe pull-request workflow.'
        )
      }
    ),
    model: tech(
      'Data modeling defines business meaning, grain, keys, measures, and history. A good model makes analytics correct and easy to understand.',
      'Requirement -> grain -> keys -> fact/dimension -> history -> validate',
      {
        'OLTP vs OLAP': topic(
          'OLTP systems optimize many small transactions; OLAP systems optimize large analytical scans and aggregates.',
          '1) Identify workload. 2) Choose normalization or denormalization. 3) Define extraction. 4) Validate.',
          'An order entry database uses normalized OLTP tables; a warehouse uses denormalized analytical tables.',
          `-- OLTP: normalized transaction
INSERT INTO orders(customer_id, status) VALUES (7, 'paid');

-- OLAP: aggregated analytics
SELECT customer_id, SUM(amount)
FROM fact_orders GROUP BY customer_id;`,
          'Using an OLTP schema for analytics creates many joins and locks. Using OLAP tables for transaction updates creates anomalies.',
          'Compare OLTP and OLAP workloads and explain why pipelines move data between them.'
        ),
        'Normalization': topic(
          'Normalization removes repeating groups and dependencies to prevent update anomalies. It is most useful for operational systems.',
          '1) Identify entities. 2) Remove repeating groups. 3) Remove partial/transitive dependencies. 4) Verify.',
          'Customer details live in customer tables rather than repeated in every order.',
          `CREATE TABLE customer (
  customer_id INT PRIMARY KEY,
  email VARCHAR(150)
);
CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT REFERENCES customer(customer_id)
);`,
          'Over-normalization creates many joins. Analytics often deliberately denormalizes for query simplicity.',
          'Explain 1NF, 2NF, and 3NF with a simple update anomaly.'
        ),
        'Star schema': topic(
          'A star schema has a central fact table linked to dimension tables. It is simple for analysts and efficient for filters and aggregations.',
          '1) Declare fact grain. 2) Add measures. 3) Add dimension keys. 4) Conform dimensions.',
          'A fact_order_line row contains order_line_id, customer_key, product_key, date_key, quantity, and amount.',
          `SELECT d.country, SUM(f.amount)
FROM fact_order_line f
JOIN dim_customer d ON d.customer_key = f.customer_key
GROUP BY d.country;`,
          'A star schema can become wide. Mixed grains cause double counting.',
          'Describe fact, dimensions, and why star schemas are easy to query.'
        ),
        'Facts and grain': topic(
          'Fact grain is the exact meaning of one fact row. Measures and fact type depend on that declared grain.',
          '1) State one-row meaning. 2) Choose transaction/snapshot/accumulating. 3) Define keys/measures.',
          'One row per order line is a transaction fact; one row per account per day is a periodic snapshot.',
          `-- Fact grain: one row per order line
CREATE TABLE fact_order_line (
  order_line_id BIGINT PRIMARY KEY,
  order_id BIGINT,
  product_key BIGINT,
  amount DECIMAL(10,2)
);`,
          'Mixing order-line and order-level facts in one table makes sums ambiguous.',
          'Explain grain before choosing measures and fact type.'
        ),
        'Slowly changing dimensions': topic(
          'SCD rules govern how dimension attributes change. Type 1 overwrites, Type 2 preserves history, and Type 3 keeps a previous value.',
          '1) Choose history requirement. 2) Add effective dates/current flag. 3) Expire old row. 4) Insert new row.',
          'A customer changes address; SCD Type 2 creates a new version with valid_from/valid_to.',
          `UPDATE dim_customer
SET valid_to = CURRENT_DATE, is_current = FALSE
WHERE customer_id = 7 AND is_current;

INSERT INTO dim_customer(customer_id, address, valid_from, is_current)
VALUES (7, 'New address', CURRENT_DATE, TRUE);`,
          'Type 1 loses history. Type 2 requires stable surrogate keys and a deterministic effective-date rule.',
          'Explain SCD Type 1, 2, and 3 and why Type 2 is common.'
        ),
        'Surrogate keys and conformed dimensions': topic(
          'Surrogate keys are warehouse-generated identifiers. Conformed dimensions are shared definitions across business processes.',
          '1) Map source natural key. 2) Assign surrogate key. 3) Reuse dimension. 4) Preserve source key.',
          'A dim_customer surrogate key decouples analytics from source customer ids.',
          `CREATE TABLE dim_customer (
  customer_key BIGINT PRIMARY KEY,
  customer_id VARCHAR(50),
  customer_name VARCHAR(100)
);`,
          'Using source IDs as warehouse keys can collide or change. A conformed dimension must have the same meaning everywhere.',
          'Explain surrogate versus natural keys and conformed dimensions.'
        ),
        'Data vault and medallion layers': topic(
          'Data Vault separates hubs, links, and satellites for auditability. Medallion organizes lakehouse data by quality: bronze, silver, gold.',
          '1) Land raw. 2) Conform. 3) Publish business-ready. 4) Preserve lineage.',
          'Bronze keeps raw events, silver cleans and conforms them, and gold publishes aggregates.',
          `-- bronze -> silver -> gold
bronze_orders  ->  silver_orders  ->  gold_daily_revenue
raw JSON         validated/schema    business aggregate`,
          'Medallion layers are not a substitute for modeling. Data Vault can become complex if the business does not need auditability.',
          'Compare Data Vault and medallion architecture.'
        )
      }
    ),
    dwh: tech(
      'A cloud warehouse separates compute and storage, supports columnar analytics, and needs deliberate loading, partitioning, and cost controls.',
      'Stage -> load -> transform -> cluster/partition -> serve -> monitor',
      {
        'Warehouse architecture': topic(
          'Warehouse architecture separates storage from compute and moves data through staging, transformation, and serving layers.',
          '1) Ingest raw. 2) Stage. 3) Transform. 4) Publish curated. 5) Monitor.',
          'A daily pipeline lands files in staging, merges changes, then serves a customer mart.',
          `staging_orders -> merge_orders -> fact_orders -> BI`,
          'A warehouse is not just storage. Compute sizing, identity, security, and recovery need design.',
          'Draw the warehouse flow and explain storage/compute separation.'
        ),
        'Columnar storage': topic(
          'Columnar storage keeps values from each column together, enabling compression and reading only selected columns.',
          '1) Identify selected columns. 2) Scan relevant columns. 3) Apply filters. 4) Aggregate.',
          'A query summing amount reads amount and filter columns, not every text field.',
          `SELECT SUM(order_amount)
FROM orders
WHERE order_status = 'paid';`,
          'Columnar storage is poor for single-row updates or writes. Row stores are better for transactional lookups.',
          'Explain why analytics reads less data in columnar storage.'
        ),
        'Partitioning and clustering': topic(
          'Partitioning divides a table by a high-level filter; clustering orders rows within partitions to improve pruning.',
          '1) Choose filter column. 2) Partition by date or tenant. 3) Cluster on frequent filters. 4) Verify scan.',
          'A daily orders table is partitioned by order_date and clustered by customer_id.',
          `CREATE TABLE orders_partitioned
PARTITION BY DATE(ordered_at)
AS SELECT * FROM orders;`,
          'High-cardinality partitions create too many files. Clustering does not replace partition pruning.',
          'Compare partitioning and clustering and explain a good date filter.'
        ),
        'Snowflake essentials': topic(
          'Snowflake separates storage and virtual warehouses, stages files, loads with COPY INTO, and provides Time Travel and cloning.',
          '1) Stage files. 2) Define table. 3) COPY. 4) Transform. 5) Suspend warehouse.',
          'A CSV lands in a stage and COPY INTO loads it into a staging table.',
          `COPY INTO staging_orders
FROM @orders_stage
FILE_FORMAT = (TYPE = CSV);`,
          'A warehouse left running adds cost. COPY without file tracking can load duplicate files.',
          'Explain stages, virtual warehouses, COPY, Time Travel, and cost.'
        ),
        'BigQuery essentials': topic(
          'BigQuery is serverless and bills by bytes scanned or slots. Partitioning, clustering, and selected columns control cost.',
          '1) Define partition. 2) Cluster. 3) Filter. 4) Avoid SELECT *. 5) Monitor bytes.',
          'A query filters a date partition and selects only required columns.',
          `SELECT customer_id, order_amount
FROM ` + '`project.dataset.orders`' + `
WHERE order_date = '2026-01-01';`,
          'A query that scans all partitions is expensive. SELECT * defeats column pruning.',
          'Explain serverless billing, partitioning, clustering, and result cache.'
        ),
        'Loading patterns': topic(
          'Full loads replace the target; incremental loads move only changed rows; upserts merge keys and update or insert.',
          '1) Choose load mode. 2) Define watermark/key. 3) Stage. 4) Merge. 5) Verify.',
          'An incremental customer load uses updated_at and MERGE into the target.',
          `MERGE INTO dim_customer t
USING staging_customer s
ON t.customer_id = s.customer_id
WHEN MATCHED THEN UPDATE SET email = s.email
WHEN NOT MATCHED THEN INSERT VALUES(s.customer_id, s.email);`,
          'A non-unique source key makes MERGE ambiguous. A watermark can miss late updates.',
          'Compare full, incremental, and upsert loads.'
        ),
        'Cost and performance': topic(
          'Warehouse performance and cost are controlled by scan pruning, right-sized compute, caching, clustering, and avoiding repeated heavy work.',
          '1) Inspect expensive queries. 2) Filter early. 3) Prune partitions. 4) Reduce shuffle. 5) Benchmark.',
          'A weekly review finds a query scanning all years and rewrites it to a date range.',
          `SELECT customer_id, SUM(amount)
FROM orders
WHERE order_date >= DATE '2026-01-01'
GROUP BY customer_id;`,
          'Bigger compute does not fix bad SQL. Repeated joins and SELECT * waste cost.',
          'Explain how you would reduce warehouse cost and prove improvement.'
        )
      }
    ),
    spark: tech(
      'Spark distributes transformations across partitions. Its driver builds a plan, executors run tasks, and actions trigger execution.',
      'Read -> plan -> narrow/wide transform -> action -> inspect',
      {
        'Architecture': topic('The driver creates the plan and coordinates; executors run tasks; a cluster manager allocates resources.', '1) Submit. 2) Driver plans. 3) Manager allocates. 4) Executors run tasks.', 'A Spark job reads Parquet and writes an aggregate.', `spark.read.parquet("orders").groupBy("country").sum("amount").write.parquet("result")`, 'Too few partitions underutilize the cluster; too many create overhead.', 'Explain driver, executors, tasks, partitions, and cluster manager.'),
        'DataFrames and Spark SQL': topic('DataFrames are distributed typed tables with a Catalyst-optimized plan; Spark SQL exposes the same engine with SQL syntax.', '1) Read. 2) Define schema. 3) Transform. 4) Query. 5) Action.', 'A DataFrame filters paid orders and aggregates by country.', `df.filter("status = 'PAID'").groupBy("country").sum("amount")`, 'Python UDFs are slower than built-in functions. Schema inference may scan data.', 'Compare DataFrames and Spark SQL and explain Catalyst.'),
        'Lazy evaluation': topic('Transformations build a logical plan; actions trigger execution, enabling Spark to optimize the full pipeline.', '1) Build transformations. 2) Optimize plan. 3) Action triggers. 4) Execute.', 'filter, groupBy, and select remain lazy until write or count.', `plan = df.filter("status='paid'").groupBy("country").count()
plan.write.parquet("out")`, 'A count may trigger recomputation unless data is cached. Lazy plans can hide errors until action.', 'Explain transformation versus action and why lazy evaluation helps.'),
        'Narrow vs wide transformations': topic('Narrow transformations stay within a partition; wide transformations shuffle data across partitions.', '1) Identify dependency. 2) Classify. 3) Minimize shuffle. 4) Inspect plan.', 'filter is narrow; groupBy and join are wide.', `df.filter("amount > 0")             # narrow
df.groupBy("customer_id").count()    # wide`, 'A wide transformation can be the dominant cost. Repartitioning blindly can make it worse.', 'Explain narrow versus wide transformations and shuffle.'),
        'Partitioning and skew': topic('Partitioning controls parallelism. Skew occurs when one key receives most records and one task becomes slow.', '1) Inspect key distribution. 2) Repartition. 3) Salt/broadcast. 4) Verify task durations.', 'A hot customer_id key is salted before aggregation.', `df.repartition("country").write.parquet("out")`, 'Too few partitions underuse the cluster. Too many small partitions add overhead.', 'Explain skew, salting, repartition, and coalesce.'),
        'Joins and broadcast': topic('A broadcast join sends a small table to executors. Sort-merge joins handle large-to-large tables.', '1) Estimate sizes. 2) Choose strategy. 3) Join. 4) Inspect plan.', 'A small dimension table is broadcast to a large fact table.', `from pyspark.sql.functions import broadcast
fact.join(broadcast(dim), "customer_id")`, 'Broadcasting a large table can exhaust executor memory. Join keys need compatible types.', 'Compare broadcast and sort-merge joins.')
        ,
        'Caching and memory': topic('cache/persist stores reused data in memory or disk. Memory pressure can arise from skew, wide rows, collect(), or insufficient executor memory.', '1) Identify reuse. 2) Persist appropriate level. 3) Unpersist. 4) Monitor.', 'A reused DataFrame is persisted before two actions.', `df.persist()
df.count()
df.write.parquet("out")
df.unpersist()`, 'Caching every DataFrame wastes memory. A cached DataFrame is not automatically freed.', 'Explain persist, cache, memory pressure, and collect().'),
        'Structured Streaming': topic('Structured Streaming applies the DataFrame API to unbounded data using micro-batches, checkpoints, watermarks, and sinks.', '1) Read stream. 2) Define watermark. 3) Aggregate. 4) Checkpoint. 5) Write.', 'A stream aggregates events within a 10-minute window and keeps late-event state bounded.', `stream.groupBy(window("event_time","10 minutes")).count()`, 'Without a watermark, late state grows. A sink must be idempotent for recovery.', 'Explain micro-batches, checkpoints, watermarks, and exactly-once.')
      }
    ),
    dbt: tech(
      'dbt transforms data inside the warehouse using version-controlled SQL, dependency graphs, tests, snapshots, documentation, and CI.',
      'Source -> model/ref -> test -> snapshot -> docs -> CI',
      {
        'ELT vs ETL': topic('ELT loads raw data first and transforms it in the warehouse. ETL transforms before loading.', '1) Ingest. 2) Load raw. 3) Transform in warehouse. 4) Test/publish.', 'dbt transforms raw orders after ingestion.', `SELECT * FROM {{ source('raw', 'orders') }}`, 'ELT requires strong warehouse governance. ETL can be needed for sensitive data or limited warehouse compute.', 'Compare ELT and ETL and explain dbt’s role.'),
        'Models, sources and ref': topic('A dbt model is a SELECT saved as a view/table. source() declares raw tables; ref() declares model dependencies.', '1) Declare source. 2) Create model. 3) ref upstream. 4) Build graph.', 'A mart model refs a cleaned staging model.', `SELECT order_id, amount
FROM {{ ref('stg_orders') }}
WHERE status = 'paid'`, 'Using a hard-coded table bypasses lineage and build order.', 'Explain source(), ref(), and the dependency graph.'),
        'Materializations': topic('Materializations decide whether a model is a view, table, incremental table, or ephemeral CTE.', '1) Choose freshness. 2) Choose cost. 3) Configure. 4) Test rerun.', 'An incremental model processes only rows newer than the prior maximum.', `{{ config(materialized='incremental') }}
SELECT * FROM raw_orders
{% if is_incremental() %}
WHERE updated_at > (SELECT MAX(updated_at) FROM {{ this }})
{% endif %}`, 'A view can be slow; an incremental model can miss updates if the watermark is wrong.', 'Compare view, table, incremental, and ephemeral.'),
        'Tests and documentation': topic('dbt tests check uniqueness, nulls, relationships, and custom SQL. Documentation explains lineage and business meaning.', '1) Define tests. 2) Run build. 3) Review failures. 4) Publish docs.', 'A primary key test catches duplicate order ids.', `models:
  - name: fct_orders
    columns:
      - name: order_id
        tests: [unique, not_null]`, 'A passing generic test does not prove all business rules. Tests need ownership and freshness.', 'Explain generic tests, singular tests, and lineage.'),
        'Snapshots': topic('Snapshots preserve changes to mutable source tables using validity periods, implementing SCD Type 2.', '1) Define unique key. 2) Choose strategy. 3) Snapshot. 4) Query history.', 'A customer snapshot retains old and new addresses.', `{% snapshot dim_customer_snapshot %}
{{ config(target_schema='snapshots', unique_key='customer_id', strategy='timestamp', updated_at='updated_at') }}
SELECT * FROM raw_customer
{% endsnapshot %}`, 'A missing or unstable updated_at makes history unreliable.', 'Explain snapshot strategy and SCD Type 2.'),
        'Macros and CI': topic('Macros reuse Jinja logic. CI runs dbt build/tests on pull requests and prevents broken models from merging.', '1) Extract repeated logic. 2) Macro. 3) Add CI. 4) Run slim build.', 'A macro centralizes a case conversion used by several models.', `{% macro cents_to_dollars(column) %}
({{ column }} / 100.0)
{% endmacro %}`, 'Macros can hide complex SQL and make debugging harder. CI must use representative schemas.', 'Explain Jinja macros and a dbt CI workflow.')
      }
    ),
    airflow: tech(
      'Airflow schedules DAGs of tasks, manages dependencies and retries, and provides observability for pipeline runs.',
      'DAG -> interval -> task -> retry -> monitor -> backfill',
      {
        'DAGs and tasks': topic('A DAG is an acyclic dependency graph. Tasks define units of work and operators define how they execute.', '1) Define DAG. 2) Define tasks. 3) Set dependencies. 4) Schedule.', 'extract >> transform >> load defines execution order.', `with DAG("daily_sales", schedule="@daily", start_date=datetime(2026,1,1)) as dag:
    extract >> transform >> load`, 'A DAG with cycles cannot run. A task should do one clear unit of work.', 'Explain DAG, task, operator, and dependency.'),
        'Scheduling and data intervals': topic('A scheduled run covers a logical data interval, often ending before the actual run time.', '1) Define schedule. 2) Use logical date. 3) Set interval. 4) Avoid wall-clock assumptions.', 'A daily run for 2026-01-01 may execute on 2026-01-02.', `@daily
data_interval_start='2026-01-01'
data_interval_end='2026-01-02'`, 'Using current wall-clock time creates off-by-one-day bugs.', 'Explain logical date versus actual run time.'),
        'Retries and failure handling': topic('Retries handle transient failures. Alerts, SLAs, callbacks, and timeouts make failures visible.', '1) Set retry. 2) Set delay/timeout. 3) Alert. 4) Diagnose.', 'A task retries twice with exponential delay and alerts on final failure.', `retries=3, retry_delay=timedelta(minutes=5)`, 'Retrying every failure can overload a source. A retry must preserve idempotency.', 'Explain retry policy, timeout, SLA, and alerting.'),
        'Idempotency': topic('An idempotent rerun produces the same result without duplicates or extra side effects.', '1) Define business key. 2) Replace partition or merge. 3) Retry. 4) Compare output.', 'A daily partition is overwritten instead of appended.', `DELETE FROM sales WHERE day = '{{ ds }}';
INSERT INTO sales SELECT * FROM staging WHERE day = '{{ ds }}';`, 'Blind append creates duplicates after retry. A rerun must handle partial success.', 'Explain idempotency and a safe retry pattern.'),
        'Backfills and catchup': topic('A backfill reruns historical intervals after a fix or new pipeline. Catchup controls automatic historical scheduling.', '1) Choose intervals. 2) Limit concurrency. 3) Backfill. 4) Validate.', 'A six-month backfill reruns one month at a time.', `airflow dags backfill --start-date 2025-07-01 --end-date 2026-01-01 daily_sales`, 'Backfills can overload sources and cause duplicate outputs. Catchup can launch many runs unexpectedly.', 'Explain backfill, catchup, concurrency, and validation.'),
        'Sensors, XComs and dependencies': topic('Sensors wait for external conditions. XComs pass small metadata; large data should move through storage.', '1) Define wait condition. 2) Set timeout. 3) Use XCom only for small metadata.', 'A sensor waits for a file, then a transform task reads it.', `file_sensor >> transform`, 'Polling forever wastes resources. Passing a large DataFrame through XCom is unsafe.', 'Compare sensors and XComs and explain task groups/datasets.'),
        'Executors and alternatives': topic('Executors determine how tasks run. Local, Celery, and Kubernetes executors have different scaling and operational models.', '1) Identify scale. 2) Choose executor. 3) Configure resources. 4) Monitor.', 'A Kubernetes executor launches isolated task pods.', `executor = KubernetesExecutor`, 'A local executor is not suitable for distributed scale. A modern alternative may be better for asset-centric workflows.', 'Compare executors and mention Dagster/Prefect.')
      }
    ),
    kafka: tech(
      'Kafka is a durable ordered event log. Topics are partitioned, keys determine partition placement, and consumer offsets track progress.',
      'Producer -> topic/partition -> offset -> consumer -> idempotent sink',
      {
        'Topics and partitions': topic('A topic is a log; partitions enable parallelism and preserve ordering only within one partition.', '1) Define topic. 2) Choose key. 3) Partition. 4) Preserve per-key order.', 'Order events with the same order_id use the same partition.', `producer.send("orders", key=order_id, value=payload)`, 'Kafka guarantees order within a partition, not across partitions.', 'Explain topic, partition, key, and ordering guarantee.'),
        'Producers': topic('A producer serializes a record, chooses a partition, sends it, and handles acknowledgements/retries.', '1) Serialize. 2) Choose key. 3) Set acks/retries. 4) Observe result.', 'A producer sends an order event with idempotence enabled.', `producer.send("orders", key=order_id, value=payload)`, 'Retries can duplicate a record unless idempotence and sink semantics are considered.', 'Explain acks, retries, idempotence, and partition key.'),
        'Consumers and groups': topic('Consumers in a group share partitions. Offsets mark progress and enable replay.', '1) Join group. 2) Assign partitions. 3) Process. 4) Commit offset.', 'A group with two consumers processes partitions in parallel.', `consumer.commit()` , 'Committing before processing can lose records; committing after can duplicate.', 'Explain consumer groups, offsets, and commit timing.'),
        'Delivery semantics': topic('At-most-once can lose data, at-least-once can duplicate, and exactly-once requires transactional/idempotent handling.', '1) Choose semantics. 2) Configure producer/consumer. 3) Make sink idempotent.', 'At-least-once plus an idempotent database key is common.', `MERGE INTO target USING event ON event_id`, 'Exactly-once is a system property, not a single Kafka setting.', 'Compare at-most, at-least, and exactly-once.'),
        'Retention and compaction': topic('Retention keeps records by time/size. Compaction keeps the latest value per key.', '1) Set retention. 2) Choose compacted log. 3) Replay.', 'A compacted customer topic keeps the latest customer state.', `cleanup.policy=compact`, 'Compaction does not remove all historical values instantly.', 'Explain retention, replay, and compaction.'),
        'Schema Registry': topic('Schema Registry stores schemas and compatibility rules so producers and consumers evolve safely.', '1) Register schema. 2) Choose compatibility. 3) Produce/consume. 4) Validate.', 'An optional field is added backward-compatibly.', `schema = {"type":"record","name":"Order","fields":[...]}`, 'Deleting/renaming required fields can break consumers.', 'Explain Avro/Protobuf compatibility and evolution.'),
        'Connect and stream processing': topic('Kafka Connect moves data in/out. Stream processors join, aggregate, and window events with event-time semantics.', '1) Configure connector. 2) Transform. 3) Process. 4) Sink.', 'A CDC connector streams database changes into Kafka.', `source.connector=PostgresCdc`, 'A connector without schema and failure handling can create silent data loss.', 'Compare Kafka Connect, Kafka Streams, and Flink.')
      }
    ),
    lake: tech(
      'A lakehouse combines cheap object storage with transactional table metadata, schema evolution, time travel, and reliable writes.',
      'Raw files -> table format -> partition/compact -> quality -> govern',
      {
        'Lake, warehouse, lakehouse': topic('A lake stores raw files cheaply, a warehouse serves governed analytics, and a lakehouse adds transactional tables over lake storage.', '1) Store raw. 2) Add table metadata. 3) Apply quality. 4) Serve.', 'A lakehouse stores Delta/Iceberg tables on object storage and supports ACID.', `bronze -> silver -> gold`, 'A lake without governance is not automatically trustworthy.', 'Compare lake, warehouse, and lakehouse.'),
        'File formats': topic('Parquet/ORC are columnar; Avro is row-oriented. Format choice depends on read pattern and schema.', '1) Identify read pattern. 2) Choose format. 3) Compress. 4) Validate.', 'Parquet suits analytics; Avro suits streaming records.', `df.write.parquet("orders")`, 'A file format alone does not provide transactions or time travel.', 'Compare Parquet, ORC, Avro, and CSV.'),
        'Table formats': topic('Delta Lake, Iceberg, and Hudi add transaction logs over files for ACID, schema evolution, time travel, and upserts.', '1) Write files. 2) Commit metadata. 3) Read snapshot. 4) Evolve.', 'An Iceberg table supports a safe MERGE and time travel.', `MERGE INTO orders t USING staging s ON t.id=s.id`, 'A table format requires compaction and metadata maintenance.', 'Explain transaction log, snapshot, schema evolution, and upsert.'),
        'Partitioning and small files': topic('Partitioning prunes files. Too many tiny files add metadata and open cost.', '1) Choose moderate partition. 2) Write batches. 3) Compact. 4) Measure files.', 'A table is partitioned by date and compacted nightly.', `OPTIMIZE orders ZORDER BY (customer_id)`, 'High-cardinality partitions create thousands of folders. Compaction does not fix a bad partition key.', 'Explain small-file problem and compaction.'),
        'Medallion architecture': topic('Bronze keeps raw data, silver cleans/conforms, and gold publishes business-ready aggregates.', '1) Land raw. 2) Validate. 3) Conform. 4) Publish.', 'Raw JSON moves from bronze to silver validation and gold daily revenue.', `bronze_events -> silver_events -> gold_daily_revenue`, 'Medallion is a quality organization pattern, not a guarantee of correctness.', 'Explain bronze, silver, and gold and rebuildability.'),
        'Governance and catalogs': topic('A catalog tracks tables, schemas, lineage, ownership, and permissions. Governance makes lake data trustworthy.', '1) Register table. 2) Assign owner. 3) Apply access. 4) Track lineage.', 'A Unity/Glue catalog exposes table metadata and permissions.', `GRANT SELECT ON TABLE gold_orders TO analyst`, 'A catalog does not automatically enforce quality or correct schemas.', 'Explain catalog, lineage, permissions, and ownership.')
      }
    ),
    cloud: tech(
      'Cloud data platforms combine object storage, IAM, managed compute, networking, cost controls, and infrastructure as code.',
      'Requirement -> storage -> IAM/network -> compute -> monitor -> cost',
      {
        'Object storage': topic('Object storage stores durable blobs by key and supports lifecycle rules and server-side encryption.', '1) Define bucket. 2) Choose key layout. 3) Apply lifecycle. 4) Secure.', 'Raw events are stored by date and source prefix.', `s3://data-lake/raw/orders/2026/01/01/`, 'A public bucket or predictable key exposes data. Lifecycle rules must preserve required history.', 'Explain durability, key layout, lifecycle, and encryption.'),
        'IAM and security': topic('IAM grants identities least-privilege access. Roles are preferable to long-lived keys.', '1) Define identity. 2) Grant minimum. 3) Encrypt. 4) Audit.', 'An ETL role can read raw bucket objects and write curated objects but cannot delete.', `Principal=etl-role; Action=s3:GetObject; Resource=raw/*`, 'Wildcard permissions and embedded keys create high-risk exposure.', 'Explain least privilege, roles, encryption, and secrets.'),
        'Managed data services': topic('Managed services provide data ingestion, processing, warehouse, and orchestration without managing servers.', '1) Map requirement. 2) Choose service. 3) Integrate. 4) Monitor.', 'AWS uses S3 + Glue/EMR + Redshift; GCP uses GCS + Dataflow + BigQuery.', `S3 -> Glue -> Redshift`, 'Managed does not mean no operational design. Vendor lock-in and cost need review.', 'Map AWS/GCP/Azure services and justify one stack.'),
        'Networking basics': topic('VPCs, subnets, endpoints, and security groups control network reachability.', '1) Define private/public. 2) Create subnet. 3) Restrict ingress. 4) Validate.', 'A warehouse job uses a private endpoint to reach storage.', `VPC -> private subnet -> endpoint -> service`, 'A public endpoint or overly broad security group exposes data.', 'Explain VPC, subnet, endpoint, and security group.'),
        'Cost management': topic('Cloud cost is controlled by budgets, tags, lifecycle rules, rightsizing, serverless choices, and query scan.', '1) Tag. 2) Budget. 3) Monitor. 4) Optimize.', 'A budget alert catches a runaway warehouse job.', `budget: monthly=500; alert=80%`, 'A single large job can exceed budget. Tags without governance are unreliable.', 'Explain cost controls and a cost investigation workflow.'),
        'Infrastructure as code': topic('Infrastructure as code defines resources in reviewed, versioned files and creates repeatable environments.', '1) Declare. 2) Plan. 3) Review. 4) Apply. 5) Audit.', 'Terraform creates an encrypted S3 bucket with public access blocked.', `resource "aws_s3_bucket" "raw" {
  bucket = "company-raw-data"
}`, 'Applying without a plan can change production. State drift needs reconciliation.', 'Explain Terraform plan/apply and why IaC is repeatable.')
      }
    ),
    docker: tech(
      'Containers package code, dependencies, and runtime behavior. Docker Compose manages local multi-service stacks and CI/CD deploys reviewed artifacts.',
      'Dockerfile -> image -> container -> compose -> CI/CD -> deploy',
      {
        'Images and containers': topic('An image is an immutable filesystem/configuration; a container is a running instance.', '1) Build image. 2) Tag. 3) Run container. 4) Inspect.', 'A Python ETL image runs identically on laptop and CI.', `docker build -t etl:1.0 .
docker run --rm etl:1.0`, 'Using latest makes behavior mutable. A container is not a virtual machine.', 'Explain image versus container and immutable tags.'),
        'Dockerfiles': topic('A Dockerfile defines image layers. Dependency files should be copied first to use cache; the process should run non-root.', '1) Choose base. 2) Copy dependencies. 3) Install. 4) Copy code. 5) Set command.', 'A Python image installs requirements before copying application code.', `FROM python:3.12-slim
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . /app
CMD ["python","/app/etl.py"]`, 'A mutable base tag or root process creates reproducibility/security risk.', 'Explain layers, cache, base image, and non-root execution.'),
        'docker compose': topic('Compose starts multiple services from one YAML file and is useful for local integration stacks.', '1) Define services. 2) Define volumes/network. 3) Start. 4) Check health.', 'A local stack starts Postgres and an ETL service.', `services:
  postgres:
    image: postgres:16
  etl:
    build: .`, 'Compose health checks and startup order need explicit handling.', 'Explain compose, volumes, networks, and health checks.'),
        'Kubernetes basics': topic('Kubernetes manages Pods, Deployments, Jobs/CronJobs, and scaling for containerized workloads.', '1) Define workload. 2) Create Pod/job. 3) Configure resources. 4) Monitor.', 'A batch pipeline runs as a Kubernetes Job.', `kind: Job
spec:
  template:
    spec:
      containers:
      - name: etl
        image: etl:1.0`, 'A Pod is not a durable process; a Deployment does not replace a batch Job.', 'Explain Pod, Deployment, Job, CronJob, and service.'),
        'CI/CD': topic('CI validates code and images; CD deploys reviewed artifacts through controlled environments.', '1) Lint/test. 2) Build image. 3) Scan. 4) Deploy. 5) Roll back.', 'Every pull request runs lint, unit tests, and SQL/dbt checks.', `on: pull_request
jobs:
  test:
    steps:
      - run: pytest
      - run: dbt build`, 'A pipeline that deploys every commit without tests is unsafe.', 'Explain CI stages and a safe promotion workflow.'),
        'Testing and configuration': topic('Container tests include unit, integration, and configuration checks. Secrets and environment-specific settings stay outside the image.', '1) Unit test. 2) Integration test. 3) Validate config. 4) Scan.', 'An integration test starts a small Postgres container and runs the ETL.', `docker compose -f compose.test.yml up --abort-on-container-exit`, 'Secrets baked into an image remain in layers. Tests must represent the real dependency behavior.', 'Explain unit/integration testing and configuration injection.')
      }
    ),
    design: tech(
      'System design interviews test how you clarify requirements, choose architecture, discuss trade-offs, handle failures, and monitor the result.',
      'Clarify -> estimate -> draw -> justify -> failure -> monitor',
      {
        'Requirements and scale': topic('Requirements define volume, velocity, freshness, consumers, SLAs, budget, and correctness before tool selection.', '1) Ask questions. 2) Estimate events/storage. 3) Define SLA. 4) State assumptions.', 'A billion events/day is about 11,574 events/sec before peaks.', `events/day = 1e9
events/sec avg = 1e9 / 86400 ≈ 11,574`, 'Choosing tools before requirements creates architecture theater.', 'Explain how you clarify scale and freshness.'),
        'Batch vs streaming': topic('Batch is simpler and cheaper; streaming gives lower latency with more complexity and recovery concerns.', '1) Define freshness. 2) Compare cost. 3) Choose. 4) State fallback.', 'A daily report uses batch; a fraud alert uses streaming.', `freshness 24h -> batch
freshness 10s -> streaming`, 'Streaming is not automatically better. A batch source can satisfy a business requirement.', 'Compare batch, streaming, Lambda, and Kappa.'),
        'Ingestion patterns': topic('Ingestion pulls APIs, replicates databases, consumes events, or lands files. Raw data should be immutable enough to reprocess.', '1) Identify source. 2) Choose pull/push/CDC. 3) Land raw. 4) Track checkpoint.', 'A database uses CDC and writes change events to a topic.', `source DB -> CDC -> Kafka -> raw lake`, 'A pull without checkpointing can miss or duplicate records.', 'Explain API, file, CDC, and event ingestion.'),
        'Data quality and observability': topic('Data quality checks freshness, volume, schema, nulls, uniqueness, and business rules. Observability explains failures and impact.', '1) Define checks. 2) Emit metrics. 3) Alert. 4) Trace lineage.', 'A pipeline alerts when daily row count drops below a tolerance.', `row_count < expected * 0.8 -> alert`, 'Alerting on every anomaly creates noise. A check needs an owner and action.', 'Explain quality checks, metrics, lineage, and alerts.'),
        'Reliability': topic('Reliability uses idempotency, retries, dead-letter queues, backfills, recovery objectives, and clear ownership.', '1) Define SLA/RTO/RPO. 2) Make rerunnable. 3) Retry. 4) Quarantine. 5) Backfill.', 'A bad event goes to a dead-letter queue while valid events continue.', `valid -> publish
invalid -> dead-letter -> review`, 'A retry without idempotency duplicates data. A dead-letter queue needs monitoring.', 'Explain idempotency, retries, DLQ, RTO, and RPO.'),
        'Security and governance': topic('Security applies least privilege, encryption, masking, auditing, retention, and ownership to data.', '1) Classify data. 2) Apply IAM. 3) Mask. 4) Audit. 5) Retain.', 'PII is tokenized and analysts receive masked views.', `raw PII -> tokenized/secured -> masked analytics`, 'A role with broad access or no audit trail fails governance.', 'Explain least privilege, PII, encryption, retention, and lineage.'),
        'Interview approach': topic('A strong answer clarifies requirements, estimates scale, draws the flow, justifies choices, discusses failure modes, and closes with monitoring.', '1) Clarify. 2) Estimate. 3) Draw. 4) Justify. 5) Failure/monitor. 6) Rollout.', 'A 1-billion-events/day design starts with freshness, consumers, and cost assumptions.', `requirements -> architecture -> trade-offs -> failure -> monitoring`, 'Jumping to tools without assumptions produces a weak answer.', 'Give a structured two-minute answer and explain a trade-off.')
      }
    )
  };
})();
