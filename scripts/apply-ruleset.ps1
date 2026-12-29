<#
.SYNOPSIS
  Creates or updates the protect-main ruleset on a GitHub repository.

.DESCRIPTION
  Repositories created from a template do not inherit rulesets, so run this once per new repository.
  Requires the GitHub CLI (gh), authenticated with admin access to the target repository.
  Rulesets are enforced only on public repositories, or on private repositories with GitHub Pro, Team or Enterprise.

.EXAMPLE
  ./scripts/apply-ruleset.ps1 -Repo janabueno/my-new-app
#>
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^[^/\s]+/[^/\s]+$')]
    [string]$Repo,

    [string]$RulesetFile
)

$ErrorActionPreference = 'Stop'

# Windows PowerShell can leave $PSScriptRoot empty while prompting for -Repo.
if (-not $PSBoundParameters.ContainsKey('RulesetFile')) {
    $RulesetFile = Join-Path $PSScriptRoot '..\.github\rulesets\protect-main.json'
}

$name = (Get-Content -Raw $RulesetFile | ConvertFrom-Json).name

$existing = gh api "repos/$Repo/rulesets" 2>&1
if ($LASTEXITCODE -ne 0) {
    throw "Could not read rulesets for ${Repo}: $existing"
}

$match = $existing | ConvertFrom-Json | Where-Object { $_.name -eq $name } | Select-Object -First 1

if ($match) {
    gh api --method PUT "repos/$Repo/rulesets/$($match.id)" --input $RulesetFile | Out-Null
    $action = 'Updated'
} else {
    gh api --method POST "repos/$Repo/rulesets" --input $RulesetFile | Out-Null
    $action = 'Created'
}
if ($LASTEXITCODE -ne 0) { throw "Failed to apply ruleset '$name' to $Repo." }

Write-Host "$action ruleset '$name' on $Repo."
