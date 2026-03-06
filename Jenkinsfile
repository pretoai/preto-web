pipeline {
  agent any

  environment {
    AWS_REGION   = 'us-east-1'
    S3_BUCKET    = "preto-web-prod-943418192494"
    IMAGE_TAG    = "${BUILD_NUMBER}"
  }

  options {
    buildDiscarder(logRotator(numToKeepStr: '20'))
    timeout(time: 20, unit: 'MINUTES')
    ansiColor('xterm')
    timestamps()
  }

  stages {
    stage('Install') {
      when { branch 'main' }
      steps {
        sh '''
          cd preto-web 2>/dev/null || true
          npm ci --prefer-offline
        '''
      }
    }

    stage('Lint') {
      when { branch 'main' }
      steps {
        sh '''
          cd preto-web 2>/dev/null || true
          npm run lint
        '''
      }
    }

    stage('Build') {
      when { branch 'main' }
      environment {
        VITE_API_URL       = 'https://api.preto.ai/api/v1'
        VITE_USE_MOCK_DATA = 'false'
      }
      steps {
        sh '''
          cd preto-web 2>/dev/null || true
          npm run build
        '''
      }
    }

    stage('Deploy S3') {
      when { branch 'main' }
      steps {
        sh '''
          cd preto-web 2>/dev/null || true

          # Sync all assets with long-lived cache (content-hashed filenames)
          aws s3 sync dist/ s3://$S3_BUCKET/ \
            --delete \
            --cache-control "public,max-age=31536000,immutable" \
            --exclude "index.html" \
            --region $AWS_REGION

          # index.html must never be cached
          aws s3 cp dist/index.html s3://$S3_BUCKET/index.html \
            --cache-control "no-cache,no-store,must-revalidate" \
            --region $AWS_REGION
        '''
      }
    }

    stage('Invalidate CloudFront') {
      when { branch 'main' }
      steps {
        sh '''
          # Read distribution ID from SSM (set once via: make secrets-init)
          CF_DIST_ID=$(aws ssm get-parameter \
            --name /preto/production/CF_DIST_ID \
            --query Parameter.Value \
            --output text \
            --region $AWS_REGION 2>/dev/null || echo "")

          if [ -z "$CF_DIST_ID" ]; then
            echo "WARNING: /preto/production/CF_DIST_ID not set in SSM — skipping invalidation"
            echo "Run: aws ssm put-parameter --name /preto/production/CF_DIST_ID --value <distribution-id> --type String"
          else
            aws cloudfront create-invalidation \
              --distribution-id $CF_DIST_ID \
              --paths "/*"
            echo "CloudFront invalidation created for $CF_DIST_ID"
          fi
        '''
      }
    }
  }

  post {
    success {
      echo "preto-web build #${BUILD_NUMBER} deployed to https://app.preto.ai"
    }
    failure {
      echo "Build #${BUILD_NUMBER} failed. Check logs: ${BUILD_URL}console"
    }
    cleanup {
      sh 'rm -rf preto-web/dist preto-web/node_modules/.cache || true'
    }
  }
}
