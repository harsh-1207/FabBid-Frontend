pipeline {
    agent { label 'dev_environment' }
    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        buildDiscarder(logRotator(numToKeepStr: '3'))
        timeout(time: 45, unit: 'MINUTES')
    }
    parameters {
        string(name: 'PROJECT_DIRECTORY', defaultValue: '', description: 'Frontend path in repository')
        string(name: 'IMAGE_NAME', defaultValue: '', description: 'Existing frontend dev image tag')
        string(name: 'CONTAINER_NAME', defaultValue: '', description: 'Existing frontend container name')
        string(name: 'HOST_PORT', defaultValue: '', description: 'Separately allocated frontend port (not 8032-8038)')
    }
    environment {
        REPOSITORY_URL = 'https://10.23.240.36/22nd_Oct_Delhi/22nd_Oct_Digital_Commerce_and_Marketplace.git'
        GIT_CREDENTIALS_ID = 'fab-bid-git-credentials'
        REPOSITORY_DIRECTORY = 'repo'
        SELECTED_BRANCH = 'Dev_API_Deployment'
        PODMAN_NETWORK = 'fabbid-dev-network'
        CONTAINER_PORT = '80'
        GATEWAY_URL = 'http://fabbid-api-gateway-dev:8080'
    }
    stages {
        stage('Verify Tools and Configuration') {
            steps {
                powershell '''
                    if ($env:PROJECT_DIRECTORY -notmatch '^[a-zA-Z0-9_./-]+$' -or $env:PROJECT_DIRECTORY -match '(^|/)[.][.](/|$)' -or $env:PROJECT_DIRECTORY.StartsWith('/')) { throw 'Provide a relative frontend project path' }
                    if ($env:IMAGE_NAME -notmatch '^[a-z0-9][a-z0-9_./-]*:dev$' -or $env:CONTAINER_NAME -notmatch '^[a-zA-Z0-9][a-zA-Z0-9_.-]*$') { throw 'Provide approved frontend image and container names' }
                    if ($env:HOST_PORT -notmatch '^[0-9]{1,5}$' -or [int]$env:HOST_PORT -lt 1 -or [int]$env:HOST_PORT -gt 65535 -or [int]$env:HOST_PORT -in (8032..8038)) { throw 'Provide separately allocated frontend port' }
                    & podman network exists $env:PODMAN_NETWORK
                    if ($LASTEXITCODE -ne 0) { throw 'Deploy discovery-server first' }
                '''
                bat '''
                    @echo off
                    git --version || exit /b 1
                    node --version || exit /b 1
                    call npm --version || exit /b 1
                    podman info >nul || exit /b 1
                '''
            }
        }
        stage('Checkout') {
            steps {
                deleteDir()
                dir(env.REPOSITORY_DIRECTORY) {
                    checkout([$class: 'GitSCM', branches: [[name: "*/${env.SELECTED_BRANCH}"]], userRemoteConfigs: [[url: env.REPOSITORY_URL, credentialsId: env.GIT_CREDENTIALS_ID]]])
                }
            }
        }
        stage('Build') {
            steps {
                dir("${env.REPOSITORY_DIRECTORY}/${params.PROJECT_DIRECTORY}") {
                    bat '''
                        @echo off
                        if not exist Containerfile exit /b 1
                        if not exist nginx.conf.template exit /b 1
                        call npm ci || exit /b 1
                        call npm run build -- --configuration production || exit /b 1
                        if not exist "dist\\fabbid\\browser\\index.html" exit /b 1
                    '''
                }
            }
        }
        stage('Remove Previous Container') {
            steps {
                powershell '''
                    & podman container exists $env:CONTAINER_NAME
                    if ($LASTEXITCODE -eq 0) {
                        & podman rm --force $env:CONTAINER_NAME
                        if ($LASTEXITCODE -ne 0) { throw 'Removal failed' }
                    } elseif ($LASTEXITCODE -ne 1) { throw 'Container check failed' }
                    exit 0
                '''
            }
        }
        stage('Remove Previous Image') {
            steps {
                powershell '''
                    foreach ($tag in @($env:IMAGE_NAME, ($env:IMAGE_NAME -replace ':dev$', ':candidate'))) {
                        & podman image exists $tag
                        if ($LASTEXITCODE -eq 0) {
                            & podman rmi $tag
                            if ($LASTEXITCODE -ne 0) { throw 'Removal failed' }
                        } elseif ($LASTEXITCODE -ne 1) { throw 'Image check failed' }
                    }
                    exit 0
                '''
            }
        }
        stage('Build Podman Image') {
            steps {
                dir("${env.REPOSITORY_DIRECTORY}/${params.PROJECT_DIRECTORY}") {
                    powershell '''
                        & podman build --file Containerfile --tag $env:IMAGE_NAME .
                        if ($LASTEXITCODE -ne 0) { throw 'Image build failed' }
                    '''
                }
            }
        }
        stage('Deploy') {
            steps {
                powershell '''
                    & podman run -d --name $env:CONTAINER_NAME --network $env:PODMAN_NETWORK --restart=unless-stopped -p "$($env:HOST_PORT):80" --env GATEWAY_URL $env:IMAGE_NAME
                    if ($LASTEXITCODE -ne 0) { throw 'Deployment failed' }
                '''
            }
        }
        stage('Verify Deployment') {
            steps {
                powershell '''
                    $url = "http://localhost:$($env:HOST_PORT)/"
                    for ($i = 1; $i -le 12; $i++) {
                        try {
                            $r = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 5
                            if ($r.StatusCode -eq 200) {
                                $login = Invoke-WebRequest -UseBasicParsing -Uri "${url}login" -TimeoutSec 5
                                if ($login.StatusCode -eq 200) { exit 0 }
                            }
                        } catch { Write-Host "Waiting: $i" }
                        Start-Sleep -Seconds 5
                    }
                    throw 'Frontend unavailable'
                '''
            }
        }
    }
    post { cleanup { deleteDir() } }
}
