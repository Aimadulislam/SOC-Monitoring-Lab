<#
.SYNOPSIS
    Enterprise SOC Windows Endpoint Automation & Installer script.
.DESCRIPTION
    Automates downloading and installation of Wazuh Agent and Sysmon,
    applies the Sysmon XML config file, and registers the Agent with the Wazuh Manager.
#>

Param(
    [string]$WazuhManagerIP = "192.168.10.50",
    [string]$WazuhEnrollmentKey = "SecretWazuhSecurePassword123!"
)

Write-Host "[*] Executing Windows Endpoint SOC Hardening & Ingestion Setup..." -ForegroundColor Cyan

# 1. Elevate Privilege Check
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "Please execute this script in an administrative PowerShell terminal."
    Exit
}

# Create temp directories
$tempDir = "C:\Windows\Temp\SOC_Setup"
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

# 2. Download and Install Sysmon
Write-Host "[*] Downloading Microsoft Sysinternals Sysmon..." -ForegroundColor Yellow
$sysmonUrl = "https://download.sysinternals.com/files/Sysmon.zip"
$sysmonZip = "$tempDir\Sysmon.zip"
Invoke-WebRequest -Uri $sysmonUrl -OutFile $sysmonZip

# Extract Sysmon
Expand-Archive -Path $sysmonZip -DestinationPath "$tempDir\Sysmon" -Force

# Pull high fidelity Sysmon Config
$sysmonConfigPath = "$tempDir\sysmon_config.xml"
Write-Host "[*] Generating Local Sysmon Rule Profile..." -ForegroundColor Yellow
# Writes minimal local config or fetches full config
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/SwiftOnSecurity/sysmon-config/master/sysmonconfig-export.xml" -OutFile $sysmonConfigPath

# Install Sysmon
Write-Host "[*] Installing Sysmon service..." -ForegroundColor Green
Start-Process -FilePath "$tempDir\Sysmon\Sysmon64.exe" -ArgumentList "-accepteula -i $sysmonConfigPath" -Wait -NoNewWindow

# 3. Download and install Wazuh Agent
Write-Host "[*] Downloading Wazuh Agent Installer (v4.8.0)..." -ForegroundColor Yellow
$wazuhMsiUrl = "https://packages.wazuh.com/4.x/windows/wazuh-agent-4.8.0-1.msi"
$wazuhMsi = "$tempDir\wazuh-agent.msi"
Invoke-WebRequest -Uri $wazuhMsiUrl -OutFile $wazuhMsi

# Silent MSI installation mapping parameters directly to Wazuh Manager IP
Write-Host "[*] Installing and registering Wazuh Agent with Manager at $WazuhManagerIP..." -ForegroundColor Green
$arguments = "/q /i $wazuhMsi WAZUH_MANAGER='$WazuhManagerIP' WAZUH_REGISTRATION_SERVER='$WazuhManagerIP' WAZUH_REGISTRATION_PASSWORD='$WazuhEnrollmentKey'"
Start-Process -FilePath "msiexec.exe" -ArgumentList $arguments -Wait -NoNewWindow

# Restart services
Restart-Service -Name "Wazuh" -ErrorAction SilentlyContinue

Write-Host "[+] Windows SOC Endpoint Automation complete!" -ForegroundColor Green
