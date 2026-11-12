docker logs --since 3h unithrift-mysql-dev 2>&1 | Select-Object -Last 25
docker inspect -f '{{.State.StartedAt}} restarts={{.RestartCount}} oom={{.State.OOMKilled}}' unithrift-mysql-dev
docker stats --no-stream --format '{{.Name}} cpu={{.CPUPerc}} mem={{.MemUsage}}' unithrift-mysql-dev
