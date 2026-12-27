package com.priyanshusharan.campusiq.subjects

/** Artwork for subjects. `id` is the name already saved with a subject, from the icon set the app used before. */
private class Category(
    val icon: String,
    /** Matched against the lower-case subject name. */
    val names: List<String>,
    /** Matched against the letters that start the subject code, such as "mat" in "MAT101" or "21MAT31". */
    val codes: List<String> = emptyList(),
)

/** First match wins, so specific categories come before broad ones. */
private val CATEGORIES = listOf(
    Category("language", listOf("english", "litera"), listOf("eng")),
    Category("calculator", listOf("math", "algebra", "calculus", "discrete"), listOf("mat")),
    Category("planet", listOf("physic", "mechanics", "thermodynamics"), listOf("phy")),
    Category("flask", listOf("chem", "organic"), listOf("che")),
    Category("leaf", listOf("bio", "medic", "anatomy", "genetics", "health"), listOf("med")),
    Category("beaker", listOf("lab", "practical"), listOf("lab")),
    Category("layers", listOf("data struct", "algorithm"), listOf("dsa", "ada")),
    Category("code-slash", listOf("program", "code", "python", "java", "c++"), listOf("cse")),
    Category("settings", listOf("softw", "agile"), listOf("se")),
    Category("phone-portrait", listOf("web", "app", "mobile", "frontend", "backend"), listOf("mad")),
    Category("server", listOf("data", "dbms", "sql"), listOf("db", "ds")),
    Category("git-network", listOf("network", "cloud", "distrib")),
    Category("hardware-chip", listOf("operat", "artificial", "machine", "deep", "neural", "intelligen"), listOf("os")),
    Category("shield-checkmark", listOf("secur", "crypt", "hack", "forensic"), listOf("sec", "crp")),
    Category("trending-up", listOf("finan", "econ", "account", "market", "busines", "manage"), listOf("mgt")),
    Category("color-palette", listOf("design", "art", "draw", "ui/ux", "architect"), listOf("des")),
    Category("bicycle", listOf("sport", "physical", "gym")),
    Category("extension-puzzle", listOf("electron", "circuit", "signal"), listOf("ece", "eee")),
    Category("earth", listOf("environ", "ecolog", "sustain")),
    Category("library", listOf("histor", "geograph", "politi", "sociol", "psychol", "philos", "law", "ethic")),
    Category("school", listOf("nptel", "mooc", "seminar", "project")),
)

private val DEPARTMENT = Regex("""^\d*([a-z]+)""")

/** Suggests an icon from a subject's name and code. */
fun suggestIcon(name: String, code: String = ""): String {
    val lowerName = name.lowercase()
    val department = DEPARTMENT.find(code.lowercase())?.groupValues?.get(1).orEmpty()
    return CATEGORIES.find { category -> category.names.any { it in lowerName } || category.codes.any { department.startsWith(it) } }?.icon ?: "book"
}
