---
title: 睡眠排序 go-sleep
categories: GO
---
时间复杂度O(1)的排序

第一种

```go
//睡眠排序
func main() {
   b := [7]int{1, 7, 3, 8, 5, 3, 4}
   var wg sync.WaitGroup
   for _, v := range b {
      wg.Add(1)
      v := v
      go func() {
         defer wg.Done()
         output(v)
      }()
   }
   wg.Wait()
}

func output(v int) {
   time.Sleep(time.Duration(v) * time.Second)
   fmt.Println(v)
}
```

第二种

```go
package main

import (
	"fmt"
	"time"
)
//睡眠排序

var done = make(chan bool, 7)

func main() {
	b := [7]int{1, 7, 3, 8, 5, 3, 4}
	for _, v := range b {
		go output(v)
	}
	for {
		if len(done) == 7 {
			break
		}
	}
}

func output(v int) {
	time.Sleep(time.Duration(v) * time.Second)
	fmt.Println(v)
	done <- true
}
```

