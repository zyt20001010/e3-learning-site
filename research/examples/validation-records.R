# 公开记录的复算。用法
# Rscript --vanilla validation-records.R battery
# Rscript --vanilla validation-records.R airline
# 第二个参数可指定已下载原始文件的目录，用于离线复算。
# 电池仅需基础 R。航空 JSON 需安装 jsonlite。两项计算均为确定性计算。
args <- commandArgs(trailingOnly = TRUE)
dataset <- if (length(args)) args[[1]] else "battery"
if (!dataset %in% c("battery", "airline") || length(args) > 2L) {
  stop("用法为 Rscript --vanilla validation-records.R battery 或 airline，后可接数据目录")
}
local_dir <- if (length(args) == 2L) args[[2]] else NULL
data_file <- function(directory, filename) {
  if (!is.null(local_dir)) return(file.path(local_dir, filename))
  path <- tempfile()
  download.file(paste0(directory, filename), path, mode = "wb", quiet = TRUE)
  path
}

battery <- function() {
  directory <- paste0("https://raw.githubusercontent.com/chueh-ermon/",
                      "battery-fast-charging-optimization/",
                      "0068fd0136bcd65884f5cd94b2b967c1ba73a668/figures/fig4/")
  read_cycles <- function(file) read.csv(data_file(directory, file), check.names = FALSE,
                                         fileEncoding = "UTF-8-BOM")
  observed <- read_cycles("final_results.csv")
  predicted <- read_cycles("predictions.csv")
  stopifnot(nrow(observed) == 9L, ncol(observed) == 8L, ncol(predicted) == 8L,
            identical(observed[1:3], predicted[1:3]), !anyDuplicated(observed[1:3]))
  life <- as.matrix(observed[4:8])
  early <- as.matrix(predicted[4:8])
  stopifnot(!anyNA(life), all(rowSums(!is.na(early)) > 0))
  target_mean <- rowMeans(life)
  proxy_mean <- rowMeans(early, na.rm = TRUE)
  pairs <- combn(seq_along(target_mean), 2L)
  contrast <- function(x) x[pairs[1, ]] - x[pairs[2, ]]
  opposite <- contrast(target_mean) * contrast(proxy_mean) < 0
  result <- data.frame(protocols = nrow(life), observed = sum(!is.na(life)),
                       early = sum(!is.na(early)), pearson = cor(proxy_mean, target_mean),
                       reversals = sum(opposite), pairs = ncol(pairs),
                       same_first = which.max(proxy_mean) == which.max(target_mean))
  print(result, row.names = FALSE)
  print(cbind(observed[1:3], proxy_mean, target_mean), row.names = FALSE)
  print(t(pairs[, opposite, drop = FALSE]))
  stopifnot(result$observed == 45L, result$early == 44L, result$reversals == 4L,
            result$same_first, abs(result$pearson - 0.948895) < 0.00001)
}

airline <- function() {
  if (!requireNamespace("jsonlite", quietly = TRUE)) stop("航空记录读取需要 R 包 jsonlite")
  directory <- paste0("https://raw.githubusercontent.com/sierra-research/tau-bench/",
                      "7362a1708d720a4d697d042f21fd8637ea144c3b/historical_trajectories/")
  task_counts <- function(file, trials) {
    rows <- jsonlite::fromJSON(data_file(directory, file), simplifyVector = FALSE)
    scores <- data.frame(
      task = vapply(rows, function(x) as.integer(x$task_id), integer(1)),
      trial = vapply(rows, function(x) as.integer(x$trial), integer(1)),
      reward = vapply(rows, function(x) as.numeric(x$reward), numeric(1))
    )
    stopifnot(!anyDuplicated(scores[c("task", "trial")]), setequal(scores$task, 0:49),
              setequal(scores$trial, trials), nrow(scores) == 50L * length(trials),
              all(scores$reward %in% 0:1))
    scores <- scores[scores$trial <= 3, ]
    scores$half <- ifelse(scores$trial < 2, "first", "second")
    xtabs(reward ~ task + half, data = scores)
  }
  gpt <- task_counts("gpt-4o-airline.json", 0:3)
  sonnet <- task_counts("sonnet-35-new-airline.json", 0:7)
  stopifnot(identical(dimnames(gpt), dimnames(sonnet)))
  runs_per_half <- 2L * nrow(gpt)
  pp <- 100 * colSums(sonnet - gpt) / runs_per_half
  print(rbind(GPT_successes = colSums(gpt), Sonnet_successes = colSums(sonnet),
              difference_pp = pp))
  direction <- sign(sonnet - gpt)
  signs <- function(x) factor(x, levels = -1:1, labels = c("负", "平", "正"))
  print(table(first = signs(direction[, "first"]), second = signs(direction[, "second"])))
  agreement <- direction[, "first"] * direction[, "second"]
  totals <- c(same = sum(agreement > 0), opposite = sum(agreement < 0), tied = sum(agreement == 0))
  print(totals)
  stopifnot(all(pp == c(2, 5)), all(totals == c(11, 5, 34)))
}

if (dataset == "battery") battery() else airline()
cat(R.version.string, "\n")
