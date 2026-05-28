$baseDir = "C:\Users\2485193\Desktop\demosmart\project_micro\backend"

# Function to wait until a specific port is active
function Wait-For-Port($port, $name) {
    Write-Host "Waiting for $name to be ready on port $port..." -ForegroundColor Cyan
    while (!(Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue)) {
        Start-Sleep -Seconds 3
    }
    Write-Host "$name is UP and Running!" -ForegroundColor Green
}

function Start-Service($name, $dir, $port, $wait) {
    Write-Host "Launching $name (Target Port: $port)..." -ForegroundColor Yellow
    # Added -DskipTests to speed up compilation
    $cmd = "set SERVER_PORT=$port&&mvn spring-boot:run -DskipTests"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$baseDir\$dir'; cmd /c '$cmd'" -WindowStyle Normal

    if ($wait -gt 0) {
        Start-Sleep -Seconds $wait
    }
}

# --- 1. CLEANUP ---
Write-Host ">>> Clearing existing service ports..." -ForegroundColor Cyan
@( 8081, 8082, 8083, 8084, 8085, 8086, 8087, 8088, 8089, 8090, 8761, 8765, 8888) | ForEach-Object {
    $p = Get-NetTCPConnection -LocalPort $_ -ErrorAction SilentlyContinue
    if ($p) {
        Write-Host "Closing process on port $_..." -ForegroundColor Red
        Stop-Process -Id $p.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}

# --- 2. INSTALL FLEET SECURITY MODULE (required by all other services as a dependency) ---
Write-Host "`n>>> Installing fleetSecuritymodule to local Maven repo..." -ForegroundColor Cyan
$installResult = & cmd /c "cd /d `"$baseDir\fleetSecuritymodule`" && mvn install -DskipTests 2>&1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: fleetSecuritymodule install FAILED. Fix build errors before starting services." -ForegroundColor Red
    Write-Host $installResult
    exit 1
}
Write-Host "fleetSecuritymodule installed successfully." -ForegroundColor Green

# --- 3. START INFRASTRUCTURE (The Dependents) ---
Write-Host "`n>>> Starting Infrastructure Services..." -ForegroundColor Cyan

# Start Config Server first
Start-Service "Config-Server" "config-server" 8888 0
Wait-For-Port 8888 "Config-Server"

# Start Service Registry (Eureka)
Start-Service "Service-Registry" "service-registry" 8761 0
Wait-For-Port 8761 "Service-Registry"

# Start Auth Service (Required by Gateway for the jwt.secret)
Start-Service "Auth-Service" "fleetSecuritymodule" 8081 15

# Start API Gateway (Now that Config and Auth are likely ready)
Start-Service "API-Gateway" "api-gateway" 8765 10

# --- 4. START BUSINESS SERVICES ---
Write-Host "`n>>> Starting Business Services..." -ForegroundColor Cyan
$services = @(
    @("CarrierService",         "CarrierService",         8082),
    @("Driver_Service",         "Driver_Service",         8083),
    @("Manager_Service",        "Manager_Service",        8084),
    @("Manifest-Service",       "manifest-service",       8085),
    @("PricingRule-Service",    "pricingrule-service",    8086),
    @("Reporting-Service",      "reporting-service",      8087),
    @("CarrierAdapter-Service", "carrieradapter-service", 8088)
)

foreach ($service in $services) {
    Start-Service $service[0] $service[1] $service[2] 5
}

Write-Host "`n===============================================" -ForegroundColor Green
Write-Host "All services triggered successfully!" -ForegroundColor Green
Write-Host "Eureka: http://localhost:8761"
Write-Host "Gateway: http://localhost:8765"
Write-Host "===============================================" -ForegroundColor Green
