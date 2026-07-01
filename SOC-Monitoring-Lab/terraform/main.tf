# ==============================================================================
# Enterprise SOC Monitoring Lab - Infrastructure Blueprint
# Provider: AWS / GCP
# Purpose: Deploys virtualized lab architecture (Manager, Windows & Linux hosts)
# ==============================================================================

terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = "us-east-1"
}

# 1. VPC Configuration for Isolated Sandbox
resource "aws_vpc" "soc_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags = {
    Name = "soc-monitoring-sandbox-vpc"
  }
}

# 2. Subnet
resource "aws_subnet" "soc_subnet" {
  vpc_id            = aws_vpc.soc_vpc.id
  cidr_block        = "10.0.10.0/24"
  availability_zone = "us-east-1a"
}

# 3. Security Group with hardened ingress limits
resource "aws_security_group" "soc_sg" {
  name        = "soc-lab-sg"
  description = "Hardened security group for security ops laboratory"
  vpc_id      = aws_vpc.soc_vpc.id

  # HTTPS dashboard connection
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Wazuh Agent registration & log shipping
  ingress {
    from_port   = 1514
    to_port     = 1515
    protocol    = "tcp"
    cidr_blocks = ["10.0.10.0/24"]
  }

  # SSH Access
  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Outbound rules
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# 4. Wazuh Core Cluster Instance (Ubuntu Server)
resource "aws_instance" "wazuh_manager" {
  ami           = "ami-0c7217cdde317cfec" # Ubuntu 22.04 LTS
  instance_type = "t3.xlarge"             # Large enough for Indexer + JVM
  subnet_id     = aws_subnet.soc_subnet.id
  vpc_security_group_ids = [aws_security_group.soc_sg.id]

  tags = {
    Name = "Wazuh-Manager-Host"
  }
}
