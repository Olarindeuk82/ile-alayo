// How often rent can be paid, and how many of each fit in one year.
// Used to compare homes fairly, like ₦150,000 a week = ₦7,800,000 a year.
const RENT_PERIODS = ["year", "month", "week", "night"]

const PERIODS_IN_A_YEAR = {
    year: 1,
    month: 12,
    week: 52,
    night: 365
}

module.exports = { RENT_PERIODS, PERIODS_IN_A_YEAR }
