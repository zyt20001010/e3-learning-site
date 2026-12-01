# E3 跨领域数学结构的四个课程算例。仅用基础 R，输入均为文中合成量。
# 运行 Rscript --vanilla research/examples/shared-structures.R
options(digits = 5)
RNGkind("Mersenne-Twister", "Inversion", "Rejection")
set.seed(20261201)

# 两个容量相同、只相互交换的结点。时间以容量 / 电导或热导为单位。
laplacian <- matrix(c(1, -1, -1, 1), 2, 2)
modes <- eigen(laplacian, symmetric = TRUE)
time <- log(2) / 2
initial <- c(1, 0)
state <- drop(modes$vectors %*%
  (exp(-time * modes$values) * drop(crossprod(modes$vectors, initial))))
stopifnot(isTRUE(all.equal(state, c(0.75, 0.25))))
cat("线性扩散在半差时刻的两个状态值", state, "\n")

# 两个领域共用校准后的读数方程。delta 是第二个通道增加的灵敏度。
theta <- cbind(A = c(1, 2), B = c(2, 1))
sigma <- 0.1
contrast <- function(delta) {
  design <- rbind(c(1, 1), c(1, 1 + delta))
  means <- design %*% theta
  data.frame(delta = delta, second_A = means[2, 1], second_B = means[2, 2],
             rank = qr(design)$rank,
             sd_theta2 = if (delta == 0) NA_real_ else sqrt(2) * sigma / abs(delta))
}
contrasts <- do.call(rbind, lapply(c(0, 0.02, 0.2, 1), contrast))
stopifnot(identical(contrasts$rank, c(1L, 2L, 2L, 2L)))
print(contrasts, row.names = FALSE)

# 故障处置。两行是等概率的两类现场，每项收益是一次服务恢复的概率。
rewards <- rbind(road_open = c(wait = 0.4, send = 0.9),
                 road_closed = c(wait = 0.4, send = 0.1))
weights <- c(0.5, 0.5)
with_road <- sum(weights * apply(rewards, 1, max))
without_road <- max(drop(weights %*% rewards))
stopifnot(isTRUE(all.equal(with_road - without_road, 0.15)))
cat("保留通行信息 / 合并后的最优期望收益", with_road, without_road, "\n")

# 固定两个编码器，考察总体对齐目标中的配对信息。给定真实潜状态仅用于生成与评价。
n <- 60000L
rho <- 0.8
normal_pairs <- function(n) matrix(rnorm(2L * n), ncol = 2L)
observe <- function(z) cbind(z[, 1], z[, 2] + z[, 1]^2)
untangle <- function(x) cbind(x[, 1], x[, 2] - x[, 1]^2)
twist <- function(x) {
  z <- untangle(x)
  angle <- rowSums(z^2)
  cbind(cos(angle) * z[, 1] - sin(angle) * z[, 2],
        sin(angle) * z[, 1] + cos(angle) * z[, 2])
}
z <- normal_pairs(n)
paired <- rho * z + sqrt(1 - rho^2) * normal_pairs(n)
independent <- normal_pairs(n)
# 用独立的校准集配准正交坐标，再到 z 上核对恢复误差。
calibration <- normal_pairs(n)
compare <- function(encode) {
  h <- encode(observe(z))
  calibration_h <- encode(observe(calibration))
  fit <- svd(crossprod(calibration_h, calibration))
  orthogonal_map <- tcrossprod(fit$u, fit$v)
  c(paired_loss = mean(rowSums((h - encode(observe(paired)))^2)),
    independent_loss = mean(rowSums((h - encode(observe(independent)))^2)),
    recovery_error = mean(rowSums((h %*% orthogonal_map - z)^2)))
}
scores <- rbind(untangle = compare(untangle), twist = compare(twist))
print(scores)
# 蒙特卡洛检查：下面的容差用于本固定种子的课程例子。
stopifnot(abs(scores["untangle", "paired_loss"] - 4 * (1 - rho)) < 0.05,
          max(abs(scores[, "independent_loss"] - 4)) < 0.08,
          scores["untangle", "recovery_error"] < 1e-10,
          scores["twist", "paired_loss"] > scores["untangle", "paired_loss"])
cat(R.version.string, "\n")
